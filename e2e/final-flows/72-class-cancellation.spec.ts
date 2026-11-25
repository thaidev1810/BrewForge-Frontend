import { test, expect } from '@playwright/test'
import fs from 'node:fs'
import process from 'node:process'
import { Actors, api } from './harness.js'

test('RETEST running class cancellation UI closes only its unfinished learner and preserves other certified history', async ({ browser }, info) => {
  test.skip(process.env.E2E_USE_ISOLATED_HOST !== 'true', 'Fresh isolated class and authentication-only test users')
  test.setTimeout(120_000)
  const s = JSON.parse(fs.readFileSync(process.env.E2E_PRODUCT_LEDGER!, 'utf8'))
  const actors = new Actors(browser, String(info.project.use.baseURL), process.env.E2E_PRODUCT_OPERATIONS)
  try {
    const admin = await actors.login('ADMIN'), trainer = await actors.login('TRAINER')
    const suffix = Date.now().toString(36), username = 'cancel_' + suffix
    const learner = await api(admin, 'Users.Create', {}, { username, password: process.env.E2E_NEW_TEST_PASSWORD, email: username + '@example.invalid', fullName: 'Synthetic cancelled class ' + suffix, role: 'TRAINER', branchId: s.ids.branch }); expect(learner.ok).toBe(true)
    const today = new Date(Date.now() + 7 * 3600_000).toISOString().slice(0,10)
    const made = await api(trainer, 'TrainingClasses.Create', {}, { courseId: s.ids.course, branchId: s.ids.branch, name: s.runId + ' cancellation ' + suffix, startDate: today, endDate: today }); expect(made.ok).toBe(true)
    const id = Number(made.data.id)
    const course = await api(trainer, 'Courses.Get', { id: s.ids.course })
    expect((await api(trainer, 'TrainingClasses.AddSession', { id }, { sessionNo: 1, scheduledDate: today, startTime: '23:30', durationMinutes: 1, location: 'Synthetic cancellation test', trainerId: s.users[0].id, moduleIds: (course.data.modules as { id: number }[]).map(m => m.id) })).ok).toBe(true)
    const opened = await api(trainer, 'TrainingClasses.Open', { id }, { traineeIds: [learner.data.id] }); expect(opened.ok).toBe(true)
    const enrollmentId = Number((opened.data.enrollmentIds as number[])[0])
    await trainer.goto('/trainer/classes/' + id)
    await trainer.getByRole('button', { name: 'Hủy lớp', exact: true }).click()
    const reason = 'Synthetic class cancellation regression; no real staff schedule'
    await trainer.locator('#reason').fill(reason)
    trainer.once('dialog', dialog => dialog.accept())
    const pending = trainer.waitForResponse(r => r.request().method() === 'POST' && new URL(r.url()).pathname.endsWith('/training-classes/' + id + '/cancel'))
    await trainer.getByRole('dialog').locator('button[type=submit]').click(); expect((await pending).status()).toBe(200)
    await trainer.getByRole('dialog').locator('footer').getByRole('button', { name: 'Đóng', exact: true }).click(); await trainer.reload()
    expect((await api(trainer, 'TrainingClasses.Get', { id })).data.state).toBe('CANCELLED')
    expect((await api(trainer, 'Enrollments.Get', { id: enrollmentId })).data.state).toBe('CLOSED')
    expect((await api(trainer, 'Enrollments.Get', { id: s.ids.enrollment0 })).data.state).toBe('PASSED')
    expect((await api(trainer, 'Certificates.Get', { id: s.ids.certificate })).data.status).toBe('VALID')
    expect((await api(trainer, 'TrainingClasses.Cancel', { id }, { reason })).status).toBe(409)
    fs.writeFileSync('e2e-private/' + (process.env.E2E_OPERATIONS_PREFIX || 'operations') + '-class-cancel-20261125.json', JSON.stringify({ result: 'PASS_ISOLATED', execution: 'actual cancellation UI/HTTP/DB', classId: id, enrollmentId, learnerId: learner.data.id, reason, assertions: ['running class CANCELLED after F5', 'only its unfinished enrollment CLOSED', 'unrelated PASSED enrollment and VALID certificate retained', 'duplicate cancellation409'] }, null, 2))
  } finally { await actors.close() }
})
