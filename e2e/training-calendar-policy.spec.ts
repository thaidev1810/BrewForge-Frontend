import { expect, test, type Browser, type Page } from '@playwright/test'
import { call, login, password } from './inventory54.helpers.js'

const zones = ['Asia/Ho_Chi_Minh', 'UTC', 'America/Los_Angeles'] as const
const api = (process.env.E2E_API_BASE_URL ?? 'http://localhost:5115/api/v1').replace(/\/$/, '')

async function contextFor(browser: Browser, timezoneId: string) {
  const context = await browser.newContext({ timezoneId, viewport: { width: 1440, height: 1000 } })
  return { context, page: await context.newPage() }
}

async function signOutAndBackIn(page: Page, username: string, pw: string) {
  await page.getByRole('button', { name: 'Đăng xuất', exact: true }).click()
  await expect(page).toHaveURL(/\/login$/)
  await login(page, username, pw)
}

test('training calendar remains the same across browser timezones, reload, and a fresh login', async ({ browser, request }) => {
  test.setTimeout(180_000)
  const username = 'trainee', learnerPassword = password, learnerName = 'Bùi Anh Khoa'
  const ownCycles = await call(request, username, '/me/enrollments') as { id: number; courseId: number }[]
  const existing = ownCycles.find(cycle => cycle.courseId === 2)
  expect(existing, 'seeded learning path should assign the published PRODUCT course').toBeTruthy()
  const person = { id: 12 }

  // Read the newly-created learner's enrollment, then use the training manager
  // UI to verify the assignment result is idempotent. All reads below use the
  // same persisted enrollment ID in each independent timezone context.
  const setup = await contextFor(browser, zones[0])
  await login(setup.page, 'trainingmgr')
  await setup.page.goto('/training-manager/assignments')
  await setup.page.getByRole('button', { name: 'Thêm mới', exact: true }).click()
  const dialog = setup.page.getByRole('dialog')
  await expect(dialog).toBeVisible({ timeout: 10_000 })
  await dialog.getByRole('combobox', { name: 'Khóa học', exact: true }).selectOption('2')
  await dialog.getByRole('combobox', { name: 'Chi nhánh', exact: true }).selectOption('1')
  await dialog.getByPlaceholder('Tìm tên hoặc tên đăng nhập…').fill(username)
  const personChoice = dialog.locator(`input[type="checkbox"][value="${person.id}"]`)
  await expect(personChoice).toBeVisible()
  await personChoice.check()
  const pending = setup.page.waitForResponse(response => response.url() === `${api}/assignments` && response.request().method() === 'POST')
  setup.page.once('dialog', async prompt => { expect(prompt.type()).toBe('confirm'); await prompt.accept() })
  await dialog.locator('button[type="submit"]').click()
  const assignmentResponse = await pending
  expect(assignmentResponse.status(), await assignmentResponse.text()).toBe(201)
  const assignmentResult = await assignmentResponse.json() as { enrollmentIds: number[]; alreadyEnrolled: number[] }
  const enrollmentId = existing!.id
  expect(assignmentResult.enrollmentIds).toEqual([])
  expect(assignmentResult.alreadyEnrolled).toContain(person.id)
  await expect(dialog.getByRole('status')).toContainText('Đã có đăng ký: 1')
  await dialog.locator('footer').getByRole('button', { name: 'Đóng', exact: true }).click()

  const response = await request.get(`${api}/enrollments/${enrollmentId}`, {
    headers: { Authorization: `Bearer ${(await (await request.post(`${api}/auth/login`, { data: { username, password: learnerPassword } })).json()).accessToken}` },
  })
  expect(response.status()).toBe(200)
  const enrollment = await response.json()
  const assignedOn = enrollment.policy.assignedOn as string
  const dueDate = enrollment.dueDate as string
  const vnInstant = (value: string) => new Intl.DateTimeFormat('vi-VN', {
    year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit',
    timeZone: 'Asia/Ho_Chi_Minh', timeZoneName: 'shortOffset',
  }).format(new Date(value))
  const dueExclusiveAt = vnInstant(enrollment.policy.dueExclusiveAt as string)
  const enrolledAt = vnInstant(enrollment.enrolledAt as string)
  const policyText: string[] = []
  const outputs: Record<string, string> = {}

  for (const timezoneId of zones) {
    const managerSession = await contextFor(browser, timezoneId)
    await login(managerSession.page, 'trainingmgr')
    await managerSession.page.goto('/training-manager/assignments')
    const row = managerSession.page.locator(`[data-record-id="${enrollmentId}"]`)
    await expect(row).toContainText(learnerName)
    await expect(row).toContainText(dueDate.split('-').reverse().join('/'))
    await row.getByRole('button', { name: /Xem chi tiết/ }).click()
    await managerSession.page.getByRole('link', { name: /Xem đăng ký học & tiến độ/ }).click()
    const notice = managerSession.page.getByRole('region', { name: 'Căn cứ hạn học' })
    await expect(notice).toContainText(assignedOn.split('-').reverse().join('/'))
    await expect(notice).toContainText(`Quy định #${enrollment.policy.regulationId}`)
    await expect(notice).toContainText('giờ Việt Nam (UTC+7)')
    await expect(notice).toContainText(dueExclusiveAt)
    await expect(managerSession.page.locator('main')).toContainText(enrolledAt)
    const managerText = await notice.innerText()
    outputs[`${timezoneId}:manager`] = managerText

    const learnerSession = await contextFor(browser, timezoneId)
    await login(learnerSession.page, username, learnerPassword)
    await learnerSession.page.goto('/barista/dashboard')
    await expect(learnerSession.page.locator('main')).toContainText('Cà phê sữa đá')
    await expect(learnerSession.page.locator('main')).toContainText(dueDate.split('-').reverse().join('/'))
    await learnerSession.page.goto('/barista/learning-path')
    await expect(learnerSession.page.locator('main')).toContainText('Cà phê sữa đá')
    await learnerSession.page.goto('/barista/notifications')
    const reminder = learnerSession.page.locator('article').filter({ hasText: 'Khóa học sắp đến hạn' }).first()
    await expect(reminder).toContainText(`đến hạn ngày ${dueDate.split('-').reverse().join('/')}`)
    await expect(reminder).toContainText('30/11/2026')
    await expect(reminder).toContainText('GMT+7')
    await learnerSession.page.goto(`/barista/learning/${enrollmentId}`)
    const learnerNotice = learnerSession.page.getByRole('region', { name: 'Căn cứ hạn học' })
    await expect(learnerNotice).toContainText(assignedOn.split('-').reverse().join('/'))
    await expect(learnerNotice).toContainText(`Quy định #${enrollment.policy.regulationId}`)
    await expect(learnerNotice).toContainText('giờ Việt Nam (UTC+7)')
    await expect(learnerNotice).toContainText(dueExclusiveAt)
    await learnerSession.page.reload()
    await expect(learnerNotice).toContainText(`Hạn ${dueDate.split('-').reverse().join('/')}`)
    await signOutAndBackIn(learnerSession.page, username, learnerPassword)
    await learnerSession.page.goto(`/barista/learning/${enrollmentId}`)
    await expect(learnerNotice).toContainText(`Quy định #${enrollment.policy.regulationId}`)
    outputs[`${timezoneId}:learner`] = await learnerNotice.innerText()

    await managerSession.context.close()
    await learnerSession.context.close()
  }

  for (const value of Object.values(outputs)) policyText.push(value)
  expect(new Set(policyText.filter((_, i) => i % 2 === 0)).size).toBe(1)
  expect(new Set(policyText.filter((_, i) => i % 2 === 1)).size).toBe(1)
  await setup.context.close()
})
