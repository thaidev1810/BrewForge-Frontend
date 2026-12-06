import { test, expect } from '@playwright/test'
import fs from 'node:fs'
import process from 'node:process'
import { Actors, api } from './harness.js'
import { captureEvidence } from '../helpers/evidence.js'
test('TRAINING mixed newly assigned and already enrolled outcomes remain distinct', async ({ browser }, info) => {
  test.skip(process.env.E2E_ALLOW_BUSINESS_WRITES !== 'true', 'Authorized local writes only')
  test.setTimeout(100_000)
  const file = 'e2e-private/training-20261118.json', s = JSON.parse(fs.readFileSync(file, 'utf8')), ids = s.ids
  const save = () => fs.writeFileSync(file, JSON.stringify(s, null, 2))
  const actors = new Actors(browser, String(info.project.use.baseURL), 'e2e-private/training-20261118-operations.json')
  let stage = 'course setup'
  try {
    const trainer = await actors.login('TRAINER'), tm = await actors.login('TRAINING_MANAGER'), rd = await actors.login('RD_MANAGER')
    if (!ids.mixedCourse) { const c = await api(trainer, 'Courses.Create', {}, { title: 'TRAINING_20261118 mixed outcomes', courseType: 'INDUCTION' }); expect(c.ok).toBe(true); ids.mixedCourse = Number(c.data.id); save() }
    const course = await api(trainer, 'Courses.Get', { id: ids.mixedCourse }); expect(course.data.title).toBe('TRAINING_20261118 mixed outcomes')
    if (course.data.state === 'DRAFT') {
      const questions = await api(trainer, 'Courses.ListQuestions', { id: ids.mixedCourse })
      for (const module of course.data.modules as { id: number; lessons: unknown[] }[]) {
        expect((await api(trainer, 'CourseModules.Update', { id: module.id }, { durationMinutes: 1 })).ok).toBe(true)
        if (!module.lessons.length) expect((await api(trainer, 'CourseModules.AddLesson', { id: module.id }, { title: 'TRAINING_20261118 synthetic lesson', content: 'Synthetic technical test only. Clean the work surface.' })).ok).toBe(true)
        if (!(questions.data as unknown as { courseModuleId: number }[]).some(q => q.courseModuleId === module.id)) expect((await api(trainer, 'Courses.AddQuestion', { id: ids.mixedCourse }, { courseModuleId: module.id, questionText: 'What should be cleaned?', options: [{ key: 'A', text: 'Surface' }, { key: 'B', text: 'Nothing' }], correctOption: 'A' })).ok).toBe(true)
      }
      expect((await api(trainer, 'Courses.Submit', { id: ids.mixedCourse })).ok).toBe(true)
    }
    if ((await api(trainer, 'Courses.Get', { id: ids.mixedCourse })).data.state === 'PENDING_APPROVAL') expect((await api(rd, 'Courses.Approve', { id: ids.mixedCourse })).ok).toBe(true)
    if (!s.cases['BULK-MIXED']) {
      stage = 'one existing setup'
      const assigned = await api(tm, 'Assignments.Assign', {}, { courseId: ids.mixedCourse, branchId: ids.branch, employeeIds: [ids.user1], allTrainees: false }); expect(assigned.ok).toBe(true)
      await tm.goto('/training-manager/assignments'); await tm.getByRole('button', { name: 'Thêm mới', exact: true }).click()
      await tm.getByRole('dialog').getByLabel('Khóa học', { exact: true }).selectOption(String(ids.mixedCourse)); await tm.getByRole('dialog').getByLabel('Chi nhánh', { exact: true }).selectOption(String(ids.branch))
      const picker = tm.locator('[data-field="employeeIds"]')
      await picker.getByPlaceholder('Tìm tên hoặc tên đăng nhập…').fill('training261118_u')
      for (let i = 1; i <= 3; i++) await picker.getByRole('checkbox', { name: new RegExp('synthetic learner ' + i) }).check()
      stage = 'mixed live submission'
      tm.once('dialog', dialog => dialog.accept())
      const posted = tm.waitForResponse(r => r.request().method() === 'POST' && new URL(r.url()).pathname === '/api/v1/assignments')
      await tm.getByRole('dialog').locator('button[type=submit]').click()
      const response = await posted; expect(response.status()).toBe(201); const result = await response.json(); expect(result.enrollmentIds).toHaveLength(2); expect(result.alreadyEnrolled).toEqual([ids.user1]); expect(result.skipped).toEqual([])
      await expect(tm.getByRole('dialog').getByRole('status')).toContainText('Giao mới: 2'); await expect(tm.getByRole('dialog').getByRole('status')).toContainText('Đã có đăng ký: 1')
      await captureEvidence(tm, { runId: 'TRAINING_20261118', caseId: 'BULK-MIXED', role: 'TRAINING_MANAGER', routeTemplate: '/training-manager/assignments', phase: 'retest', scope: 'LIVE_UI', result: 'PASS', assertion: 'One real bulk result distinguishes2new and1already, no array-index identity mapping', masks: ['table'] })
      s.cases['BULK-MIXED'] = { status: 'PASS_LIVE_UI', assertion: 'Mixed request returned2new + existing user20; receipt separates outcomes; later F5/readback has exactly one enrollment per named person' }; save()
    }
    stage = 'mixed persisted readback'
    await tm.reload()
    const roster = await api(tm, 'Assignments.List', {}, undefined, { courseId: ids.mixedCourse, branchId: ids.branch, size: 100 })
    const rows = roster.data.items as { userId: number }[]
    for (const id of [ids.user1, ids.user2, ids.user3]) expect(rows.filter(r => r.userId === id)).toHaveLength(1)
  } catch { throw new Error('Sanitized mixed assignment failure at ' + stage) }
  finally { await actors.close() }
})
