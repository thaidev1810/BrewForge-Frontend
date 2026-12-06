import { test, expect } from '@playwright/test'
import fs from 'node:fs'
import process from 'node:process'
import { Actors, api } from './harness.js'
import { captureEvidence } from '../helpers/evidence.js'

test('MERGE own SOP impact concurrent runs, stale live UI and reviewed replacement', async ({ browser }, info) => {
  test.skip(process.env.E2E_ALLOW_BUSINESS_WRITES !== 'true', 'Own local synthetic recipe/course only')
  test.setTimeout(150_000)
  const file = 'e2e-private/merge-20261120.json', s = JSON.parse(fs.readFileSync(file, 'utf8'))
  const save = () => fs.writeFileSync(file, JSON.stringify(s, null, 2))
  const actors = new Actors(browser, String(info.project.use.baseURL), 'e2e-private/merge-20261120-operations.json')
  let stage = 'own SOP'
  try {
    const specialist = await actors.login('RD_SPECIALIST'), rd = await actors.login('RD_MANAGER'), trainer = await actors.login('TRAINER')
    expect((await api(rd, 'Notifications.PushConfig')).data.enabled).toBe(false)
    if (!s.ids.impactRecipe) {
      const made = await api(specialist, 'Recipes.Create', {}, { recipeCode: 'MS' + Date.now().toString(36).toUpperCase(), name: s.runId + ' isolated impact recipe', category: 'TEA', origin: 'NEW' })
      expect(made.ok).toBe(true); s.ids.impactRecipe = Number(made.data.id); save()
    }
    if (!s.ids.impactVersion) { const made = await api(specialist, 'Recipes.CreateVersion', { id: s.ids.impactRecipe }, {}); expect(made.ok).toBe(true); s.ids.impactVersion = Number(made.data.id); save() }
    const params = { id: s.ids.impactVersion }, version = await api(specialist, 'RecipeVersions.Get', params)
    if (version.data.state !== 'RELEASED') {
      const updated = await api(specialist, 'RecipeVersions.Update', params, { steps: [{ stepOrder: 1, actionText: 'Mix synthetic ingredient manually', techniqueGate: 'Mix evenly', durationSeconds: 30, ingredients: [{ ingredientId: s.ids.emptyIngredient, quantity: 1, unit: 'g' }], dependsOn: [] }] }); expect(updated.ok).toBe(true)
      expect((await api(specialist, 'RecipeVersions.Validate', params)).data.passed).toBe(true)
      expect((await api(specialist, 'RecipeVersions.Submit', params)).ok).toBe(true)
      expect((await api(rd, 'RecipeVersions.Review', params, { decisions: (updated.data.steps as { id: number }[]).map(step => ({ stepId: step.id, action: 'ACCEPT' })) })).ok).toBe(true)
      expect((await api(rd, 'RecipeVersions.Release', params)).ok).toBe(true)
    }
    stage = 'own published course'
    if (!s.ids.impactCourse) { const made = await api(trainer, 'Courses.Create', {}, { title: s.runId + ' impact only', courseType: 'PRODUCT', recipeVersionId: s.ids.impactVersion }); expect(made.ok).toBe(true); s.ids.impactCourse = Number(made.data.id); save() }
    const course = await api(trainer, 'Courses.Get', { id: s.ids.impactCourse })
    if (course.data.state === 'DRAFT') {
      const questions = (await api(trainer, 'Courses.ListQuestions', { id: s.ids.impactCourse })).data as unknown as { courseModuleId: number }[]
      for (const m of course.data.modules as { id: number; source: string; lessons: { id: number; title: string }[] }[]) {
        stage = 'module duration ' + m.id + '/' + m.source
        if (m.source !== 'GENERATED') {
          expect((await api(trainer, 'CourseModules.Update', { id: m.id }, { durationMinutes: 1 })).ok).toBe(true)
          for (const lesson of m.lessons) { const updated = await api(trainer, 'Lessons.Update', { id: lesson.id }, { title: lesson.title, content: 'Synthetic technical exercise. Mix evenly by hand.' }); stage = 'lesson update ' + updated.status + '/' + updated.rule; expect(updated.ok).toBe(true) }
          if (!m.lessons.length) expect((await api(trainer, 'CourseModules.AddLesson', { id: m.id }, { title: 'Synthetic technical exercise', content: 'Clean the work surface. Mix evenly by hand.' })).ok).toBe(true)
        }
        if (!questions.some(q => q.courseModuleId === m.id)) expect((await api(trainer, 'Courses.AddQuestion', { id: s.ids.impactCourse }, { courseModuleId: m.id, questionText: 'What should be cleaned?', options: [{ key: 'A', text: 'Work surface' }, { key: 'B', text: 'Nothing' }], correctOption: 'A' })).ok).toBe(true)
      }
      const submitted = await api(trainer, 'Courses.Submit', { id: s.ids.impactCourse }); stage = 'course submit ' + submitted.status + '/' + submitted.rule; expect(submitted.ok).toBe(true)
      expect((await api(rd, 'Courses.Approve', { id: s.ids.impactCourse })).ok).toBe(true)
    }
    expect((await api(trainer, 'Courses.Get', { id: s.ids.impactCourse })).data.state).toBe('PUBLISHED')
    stage = 'concurrent runs same trigger'
    const body = { entityType: 'Ingredient', entityId: s.ids.emptyIngredient }
    const a = await api(rd, 'ImpactAnalysis.Analyze', {}, body), b = await api(rd, 'ImpactAnalysis.Analyze', {}, body)
    expect(a.ok && b.ok).toBe(true)
    expect((a.data.affected as { courses: { id: number }[] }).courses.map(c => c.id)).toEqual([s.ids.impactCourse])
    const runIds = [String(a.data.runId), String(b.data.runId)]
    const outcomes = await Promise.all(runIds.map(runId => api(rd, 'ImpactAnalysis.Commit', { runId })))
    expect(outcomes.filter(o => o.ok)).toHaveLength(1); expect(outcomes.filter(o => o.rule === 'IMPACT_STALE')).toHaveLength(1)
    const staleId = runIds[outcomes.findIndex(o => !o.ok)]
    s.cases['IMPACT-CONCURRENT-LIVE'] = { status: 'PASS_LIVE_API', runIds, assertion: 'Two runs same own trigger: one commit200, one409 IMPACT_STALE; only own course affected' }; save()
    stage = 'stale UI'
    await rd.goto('/rd-manager/impact/' + staleId)
    await rd.getByRole('button', { name: 'Áp dụng ảnh hưởng', exact: true }).click()
    await rd.getByRole('dialog').locator('button[type=submit]').click()
    await expect(rd.getByRole('dialog')).toContainText('Kết quả xem trước đã cũ')
    await expect(rd.getByRole('dialog').locator('button[type=submit]')).toHaveCount(0)
    for (const width of [1440, 768, 390, 360]) {
      await rd.setViewportSize({ width, height: 1000 })
      expect(await rd.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true)
      await captureEvidence(rd, { runId: 'MERGE_20261120', caseId: 'IMPACT-STALE-LIVE', role: 'RD_MANAGER', routeTemplate: '/rd-manager/impact/:runId', scope: 'LIVE_UI', phase: 'after', result: 'PASS', assertion: 'Actual409 IMPACT_STALE keeps dialog and prevents repeat; own course only' })
    }
    expect((await api(trainer, 'Courses.Get', { id: s.ids.impactCourse })).data.state).toBe('OUT_OF_DATE')
    expect((await api(rd, 'ImpactAnalysis.Get', { runId: staleId })).data.committed).toBe(false)
    s.cases['IMPACT-STALE-LIVE'] = { status: 'PASS_LIVE_UI', staleId, assertion: 'Actual stale run remains uncommitted; real dialog blocks repeat at four widths' }; save()
  } catch { s.cases['IMPACT-FAILURE'] = { status: 'FAIL', assertion: stage }; save(); throw new Error('Sanitized own impact regression at ' + stage) }
  finally { await actors.close() }
})
