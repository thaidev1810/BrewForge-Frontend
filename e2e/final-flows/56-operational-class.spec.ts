import { test, expect } from '@playwright/test'
import fs from 'node:fs'
import process from 'node:process'
import { Actors, api } from './harness.js'

test('OPERATIONS PRODUCT class opens, records attendance and closes without fabricating completion', async ({ browser }, info) => {
  test.skip(process.env.E2E_USE_ISOLATED_HOST !== 'true', 'Dedicated operational test database only')
  test.setTimeout(150_000)
  const s = JSON.parse(fs.readFileSync(process.env.E2E_PRODUCT_LEDGER!, 'utf8'))
  const actors = new Actors(browser, String(info.project.use.baseURL), process.env.E2E_PRODUCT_OPERATIONS)
  let stage = 'dedicated class learner'
  try {
    const admin = await actors.login('ADMIN'), trainer = await actors.login('TRAINER')
    const suffix = Date.now().toString(36), username = 'opsclass_' + suffix
    const made = await api(admin, 'Users.Create', {}, { username, password: process.env.E2E_NEW_TEST_PASSWORD, email: username + '@example.invalid', fullName: 'Synthetic class ' + suffix, role: 'TRAINER', branchId: s.ids.branch }); expect(made.ok).toBe(true)
    const learnerId = Number(made.data.id)
    const today = new Date(Date.now() + 7 * 3600_000).toISOString().slice(0, 10)
    const created = await api(trainer, 'TrainingClasses.Create', {}, { courseId: s.ids.course, branchId: s.ids.branch, name: s.runId + ' class ' + suffix, startDate: today, endDate: today }); expect(created.ok).toBe(true)
    const classId = Number(created.data.id)
    const course = await api(trainer, 'Courses.Get', { id: s.ids.course })
    // An actual valid certificate from the completed retraining run makes learner0 eligible to teach this SOP.
    const session = await api(trainer, 'TrainingClasses.AddSession', { id: classId }, { sessionNo: 1, scheduledDate: today, startTime: new Date(Date.now() + 7 * 3600_000).toISOString().slice(11,16), durationMinutes: 1, location: 'Synthetic test room', trainerId: s.users[0].id, moduleIds: (course.data.modules as { id: number }[]).map(m => m.id) }); expect(session.ok).toBe(true)
    stage = 'open class UI with named learner'
    await trainer.goto('/trainer/classes/' + classId)
    await trainer.getByRole('button', { name: 'Mở lớp & giao khóa', exact: true }).click()
    const picker = trainer.locator('[data-field="traineeIds"]')
    await picker.getByPlaceholder('Tìm tên hoặc tên đăng nhập…').fill(username)
    await picker.locator(`input[type=checkbox][value="${learnerId}"]`).check()
    const opened = trainer.waitForResponse(r => r.request().method() === 'POST' && new URL(r.url()).pathname.endsWith('/training-classes/' + classId + '/open'))
    await trainer.getByRole('dialog').locator('button[type=submit]').click()
    const response = await opened; expect(response.status()).toBe(200); const result = await response.json()
    const enrollmentId = Number(result.enrollmentIds[0]); expect(enrollmentId).toBeGreaterThan(0)
    await trainer.getByRole('dialog').locator('footer').getByRole('button', { name: 'Đóng', exact: true }).click()
    stage = 'attendance UI'
    await trainer.getByRole('tab', { name: 'Buổi học', exact: true }).click()
    stage = 'select class session'; await trainer.getByRole('tabpanel', { name: 'Buổi học', exact: true }).getByRole('button', { name: 'Xem chi tiết →', exact: true }).first().click()
    await trainer.getByRole('tab', { name: 'Học viên & điểm danh', exact: true }).click()
    stage = 'attendance dialog'; await trainer.getByRole('button', { name: 'Ghi điểm danh', exact: true }).click()
    await trainer.locator('[id="entries[0].status"]').selectOption('PRESENT')
    const attendance = trainer.waitForResponse(r => r.request().method() === 'PUT' && new URL(r.url()).pathname.includes('/attendance'))
    await trainer.getByRole('dialog').locator('button[type=submit]').click(); expect((await attendance).status()).toBe(200)
    await trainer.getByRole('dialog').locator('footer').getByRole('button', { name: 'Đóng', exact: true }).click()
    stage = 'close class UI preserves uncertified enrollment'
    await trainer.getByRole('button', { name: 'Kết thúc lớp', exact: true }).click()
    const closing = trainer.waitForResponse(r => r.request().method() === 'POST' && new URL(r.url()).pathname.endsWith('/training-classes/' + classId + '/close'))
    trainer.once('dialog', dialog => dialog.accept())
    await trainer.getByRole('dialog').locator('button[type=submit]').click(); expect((await closing).status()).toBe(200)
    await trainer.getByRole('dialog').locator('footer').getByRole('button', { name: 'Đóng', exact: true }).click(); await trainer.reload()
    expect((await api(trainer, 'TrainingClasses.Get', { id: classId })).data.state).toBe('CLOSED')
    const learner = await actors.loginGenerated(username, process.env.E2E_NEW_TEST_PASSWORD!, '/trainer/dashboard')
    expect((await api(learner, 'Enrollments.Get', { id: enrollmentId })).data.state).not.toBe('PASSED')
    expect((await api(learner, 'Certificates.Mine')).data).toEqual([])
    fs.writeFileSync('e2e-private/' + (process.env.E2E_OPERATIONS_PREFIX || 'operations') + '-class-20261125.json', JSON.stringify({ classId, sessionId: session.data.id, enrollmentId, learnerId, status: 'PASS_ISOLATED', execution: 'actual UI/HTTP with isolated PostgreSQL', assertions: ['named learner opened via UI', 'PRESENT attendance persisted', 'class CLOSED survives F5', 'class close does not award certificate or mark learner PASSED'] }, null, 2))
  } catch { throw new Error('Sanitized operational class failure at ' + stage) }
  finally { await actors.close() }
})
