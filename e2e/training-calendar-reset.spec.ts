import { expect, test, type Page } from '@playwright/test'
import { call, fill, login, password, submit } from './inventory54.helpers.js'

const api = (process.env.E2E_API_BASE_URL ?? 'http://localhost:5115/api/v1').replace(/\/$/, '')
const enrollmentId = Number(process.env.TRAINING_CALENDAR_RESET_ID ?? 0)
const learnerUsername = process.env.TRAINING_CALENDAR_RESET_USERNAME ?? ''

async function backTo(page: Page, username: string) {
  await page.getByRole('button', { name: 'Đăng xuất', exact: true }).click()
  await expect(page).toHaveURL(/\/login$/)
  await login(page, username, password)
}

test('policy changes stay with new cycles; reset keeps attempts and survives a late old read', async ({ browser, request }) => {
  test.skip(!enrollmentId || !learnerUsername, 'Requires the isolated locked-enrollment fixture described in training-calendar-policy.md')
  test.setTimeout(180_000)
  const before = await call(request, 'trainingmgr', `/enrollments/${enrollmentId}`) as {
    state: string; dueDate: string; enrolledAt: string;
    policy: { assignedOn: string; regulationId: number; dueDays: number; maxRetakes: number; minAttendancePct: number }
  }
  expect(before.state).toBe('LOCKED')
  const oldAttempts = await call(request, 'trainingmgr', `/enrollments/${enrollmentId}/quiz-attempts`) as unknown[]
  const oldSnapshot = { ...before.policy, dueDate: before.dueDate, enrolledAt: before.enrolledAt }
  const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Ho_Chi_Minh' }).format(new Date())
  const context = await browser.newContext({ timezoneId: 'America/Los_Angeles', viewport: { width: 1440, height: 1000 } })
  const manager = await context.newPage()
  await login(manager, 'trainingmgr')

  // The regulation change is made through the authorized manager UI.
  await manager.goto('/training-manager/regulations')
  await manager.getByRole('button', { name: 'Thêm mới', exact: true }).click()
  const ruleDialog = manager.getByRole('dialog')
  await fill(manager, {
    courseType: 'INDUCTION', mandatoryForRole: 'TRAINEE', prerequisiteType: '',
    dueDays: '2', maxRetakes: '0', minAttendancePct: '75', effectiveFrom: today,
  })
  const changed = await submit(manager, '/training-regulations', 201) as { id: number; dueDays: number; maxRetakes: number; minAttendancePct: number }
  expect(changed).toMatchObject({ dueDays: 2, maxRetakes: 0, minAttendancePct: 75 })
  await expect(ruleDialog).toHaveCount(0)

  // Readback/F5 proves the in-flight cycle still carries its original rules.
  await manager.goto(`/training-manager/enrollments/${enrollmentId}`)
  const policyNotice = manager.getByRole('region', { name: 'Căn cứ hạn học' })
  const oldDetails = policyNotice.locator('details')
  await oldDetails.locator('summary').click()
  await expect(oldDetails).toContainText(`Quy định #${oldSnapshot.regulationId}`)
  await expect(oldDetails).toContainText(`Hạn ${oldSnapshot.dueDays} ngày`)
  await manager.reload()
  await oldDetails.locator('summary').click()
  await expect(oldDetails).toContainText(`Quy định #${oldSnapshot.regulationId}`)
  await expect(oldDetails).toContainText(`Hạn ${oldSnapshot.dueDays} ngày`)

  // Start a refresh from the assignments route and hold that old-cycle GET.
  // The reset can proceed from the cached locked cycle; releasing the old
  // response afterwards must not leave the new cycle on its stale snapshot.
  await manager.getByRole('link', { name: /Quay lại đội ngũ/ }).click()
  let releaseOld!: () => void
  const oldResponseHeld = new Promise<void>(resolve => { releaseOld = resolve })
  let held = false, enrollmentGets = 0
  await manager.route(`${api}/enrollments/${enrollmentId}`, async route => {
    if (!held && route.request().method() === 'GET') {
      enrollmentGets++
      held = true
      await oldResponseHeld
    } else if (route.request().method() === 'GET') {
      enrollmentGets++
    }
    await route.continue()
  })
  const row = manager.locator(`[data-record-id="${enrollmentId}"]`)
  await row.getByRole('button', { name: /Xem chi tiết/ }).click()
  await manager.getByRole('link', { name: /Xem đăng ký học & tiến độ/ }).click()
  await expect.poll(() => held).toBe(true)
  await expect(manager.getByRole('button', { name: 'Mở lại đăng ký bị khóa', exact: true })).toBeVisible()

  await manager.getByRole('button', { name: 'Mở lại đăng ký bị khóa', exact: true }).click()
  const resetResponsePromise = manager.waitForResponse(response => response.url() === `${api}/enrollments/${enrollmentId}/reset` && response.request().method() === 'POST')
  await manager.getByRole('dialog').locator('button[type="submit"]').click()
  const resetResponse = await resetResponsePromise
  expect(resetResponse.status(), await resetResponse.text()).toBe(200)
  const reset = await resetResponse.json()
  expect(reset.policy).toMatchObject({ regulationId: changed.id, dueDays: 2, maxRetakes: 0, minAttendancePct: 75 })
  releaseOld()
  await expect.poll(() => enrollmentGets).toBeGreaterThan(1)
  await expect(policyNotice).toContainText(`Quy định #${changed.id}`)
  await expect(policyNotice).not.toContainText(`Quy định #${oldSnapshot.regulationId}`)
  await manager.unroute(`${api}/enrollments/${enrollmentId}`)

  await expect.poll(async () => (await call(request, 'trainingmgr', `/enrollments/${enrollmentId}`)).policy.regulationId).toBe(changed.id)
  await manager.getByRole('dialog').locator('footer').getByRole('button', { name: 'Đóng', exact: true }).click()
  await manager.reload()
  await policyNotice.locator('details summary').click()
  await expect(policyNotice).toContainText(`Quy định #${changed.id}`)
  await expect(policyNotice).toContainText('Hạn 2 ngày')
  await expect(policyNotice).toContainText('Thi lại 0 lần')

  const history = await call(request, 'trainingmgr', `/enrollments/${enrollmentId}/quiz-attempts`) as unknown[]
  expect(history).toHaveLength(oldAttempts.length)
  await manager.getByRole('tab', { name: 'Tóm tắt quiz', exact: true }).click()
  await expect(manager.getByText('Bài thi của chu kỳ trước', { exact: true })).toBeVisible()

  // Learner's independently authenticated read must refetch the new cycle.
  const learner = await context.newPage()
  await login(learner, learnerUsername, password)
  await learner.goto(`/barista/learning/${enrollmentId}`)
  const learnerPolicy = learner.getByRole('region', { name: 'Căn cứ hạn học' })
  await learnerPolicy.locator('details summary').click()
  await expect(learnerPolicy).toContainText(`Quy định #${changed.id}`)
  await expect(learnerPolicy).toContainText('Hạn 2 ngày')
  await learner.reload()
  await expect(learnerPolicy).toContainText(`Quy định #${changed.id}`)
  await backTo(learner, learnerUsername)
  await learner.goto(`/barista/learning/${enrollmentId}`)
  await expect(learnerPolicy).toContainText(`Quy định #${changed.id}`)

  expect(oldSnapshot.dueDate).not.toBe(reset.dueDate)
  await context.close()
})
