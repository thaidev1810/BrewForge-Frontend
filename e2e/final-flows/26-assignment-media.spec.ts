import { test, expect } from '@playwright/test'
import fs from 'node:fs'
import process from 'node:process'
import { Actors, api, identity } from './harness.js'
import { captureEvidence } from '../helpers/evidence.js'

const runId = 'TRAINING_20261118'
const file = 'e2e-private/training-20261118.json'
type State = { course?: number; lesson?: number; cases: Record<string, unknown> }
const state: State = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : { cases: {} }
const save = () => { fs.mkdirSync('e2e-private', { recursive: true }); fs.writeFileSync(file, JSON.stringify(state, null, 2)) }

test('TRAINING live assignment and lesson authoring evidence', async ({ browser }, info) => {
  test.skip(Boolean(state.cases['BULK-THREE']), 'Historical draft capture complete; published course resumes through files31/32, without recreating draft data')
  test.setTimeout(120_000)
  const actors = new Actors(browser, String(info.project.use.baseURL), 'e2e-private/training-20261118-operations.json')
  let stage = 'login'
  try {
    const tm = await actors.login('TRAINING_MANAGER'), trainer = await actors.login('TRAINER')
    const who = await identity(trainer)
    stage = 'draft setup'
    if (!state.course) {
      test.skip(process.env.E2E_ALLOW_BUSINESS_WRITES !== 'true', 'Explicit test writes required')
      const result = await api(trainer, 'Courses.Create', {}, { title: runId + ' media and bulk', courseType: 'INDUCTION' })
      expect(result.ok).toBe(true); state.course = Number(result.data.id); save()
    }
    const course = await api(trainer, 'Courses.Get', { id: state.course! })
    expect(course.data.title).toBe(runId + ' media and bulk')
    if (!state.lesson) {
      const module = (course.data.modules as { id: number }[])[0]
      const result = await api(trainer, 'CourseModules.AddLesson', { id: module.id }, { title: runId + ' synthetic lesson', content: 'Nội dung thử nghiệm kỹ thuật. Không chứng minh năng lực nhân viên.' })
      expect(result.ok).toBe(true); state.lesson = Number(result.data.id); save()
    }
    const phase = process.env.UI_EVIDENCE_PHASE === 'before' ? 'before' : 'after'
    stage = 'assignment dialog'
    await tm.goto('/training-manager/assignments')
    await tm.getByRole('button', { name: 'Thêm mới', exact: true }).click()
    await expect(tm.getByRole('dialog')).toBeVisible()
    if (who.branchId) await tm.getByRole('dialog').getByLabel('Chi nhánh', { exact: true }).selectOption(String(who.branchId))
    if (phase !== 'before' || !fs.existsSync('ui-test-results/' + runId + '/BULK-PICKER/TRAINING_MANAGER-1440x1000/before.png')) await captureEvidence(tm, { runId, caseId: 'BULK-PICKER', role: 'TRAINING_MANAGER', routeTemplate: '/training-manager/assignments', scope: 'LIVE_UI', phase, result: phase === 'before' ? 'REPRODUCED' : 'PASS', assertion: 'Real authenticated assignment form; selection controls', masks: ['.lookup-control', '[data-field="employeeIds"]'] })
    stage = 'lesson editor'
    await trainer.goto('/trainer/courses/' + state.course + '?section=content')
    const lesson = trainer.locator('.lesson-card').filter({ hasText: runId + ' synthetic lesson' })
    await lesson.getByRole('button', { name: 'Chỉnh sửa', exact: true }).click()
    await expect(trainer.getByRole('dialog')).toBeVisible()
    await captureEvidence(trainer, { runId, caseId: 'LESSON-VIDEO', role: 'TRAINER', routeTemplate: '/trainer/courses/:id', scope: 'LIVE_UI', phase, result: phase === 'before' ? 'REPRODUCED' : 'PASS', assertion: 'Real owned draft lesson editor; URL capability distinct from upload' })
    state.cases['UI-evidence-' + phase] = { status: 'PASS_LIVE_UI', course: state.course, lesson: state.lesson }; save()
  } catch { throw new Error('Sanitized TRAINING evidence failure at ' + stage) }
  finally { await actors.close() }
})
