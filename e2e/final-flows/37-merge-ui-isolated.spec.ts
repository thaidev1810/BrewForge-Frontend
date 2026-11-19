import { test, expect, type Page } from '@playwright/test'
import { captureEvidence } from '../helpers/evidence.js'

async function fixture(page: Page, role: string, handler: (path: string, method: string) => unknown) {
  await page.route('**/api/v1/**', async route => {
    const path = new URL(route.request().url()).pathname.replace('/api/v1', ''), method = route.request().method()
    const user = { id: 987, username: 'TEST_ONLY', fullName: 'TEST_ONLY', email: 'test@example.invalid', role, branchId: null, status: 'ACTIVE', permissions: [] }
    const data = path === '/auth/login' ? { accessToken: 'TEST_ONLY', refreshToken: 'TEST_ONLY', user } : path === '/auth/me' ? user : path.endsWith('/unread-count') ? { count: 1 } : handler(path, method)
    const refusal = data && typeof data === 'object' && 'rule' in data
    await route.fulfill({ status: refusal ? 409 : 200, contentType: 'application/json', body: JSON.stringify(data ?? { items: [], total: 0, page: 1, size: 20 }) })
  })
  await page.goto('/login'); await page.locator('#username').fill('TEST_ONLY'); await page.locator('#password').fill('TEST_ONLY')
  await page.getByRole('button', { name: 'Đăng nhập', exact: true }).click(); await page.waitForURL('**/dashboard')
}

test('ISOLATED stale preview stays distinct, keeps dialog and cannot be committed again at four widths', async ({ page }) => {
  const runId = 'a'.repeat(32); let commits = 0, analyses = 0
  await fixture(page, 'RD_MANAGER', (path, method) => {
    if (method === 'POST' && path.endsWith('/commit')) { commits++; return { code: 'RULE_VIOLATION', rule: 'IMPACT_STALE', message: 'TEST_ONLY stale', details: [{ field: 'affected', issue: 'Certificate 11: NEWLY_AFFECTED' }] } }
    if (method === 'POST' && path === '/impact-analysis') analyses++
    if (path === '/impact-analysis/' + runId) return { runId, trigger: { entityType: 'Ingredient', entityId: 1 }, affected: { recipeVersions: [], courses: [], certificates: [], liveBranches: [] }, committed: false, warning: null }
  })
  await page.goto('/rd-manager/impact/' + runId)
  await page.getByRole('button', { name: 'Áp dụng ảnh hưởng', exact: true }).click()
  await page.getByRole('dialog').locator('button[type=submit]').click()
  await expect(page.getByRole('dialog').locator('button[type=submit]')).toHaveCount(0)
  await expect(page.getByRole('dialog')).toContainText('Kết quả xem trước đã cũ')
  expect(commits).toBe(1); expect(analyses).toBe(0)
  for (const width of [1440, 768, 390, 360]) {
    await page.setViewportSize({ width, height: 1000 }); expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true)
    await captureEvidence(page, { runId: 'MERGE_20261120', caseId: 'IMPACT-STALE', role: 'RD_MANAGER', routeTemplate: '/rd-manager/impact/:runId', scope: 'ISOLATED_UI', phase: 'after', result: 'PASS', assertion: '409 stale keeps dialog; submit disabled; no analyze or commit replay' })
  }
  await page.getByRole('dialog').getByRole('button', { name: 'Đóng', exact: true }).click()
  await expect(page.getByRole('button', { name: 'Áp dụng ảnh hưởng', exact: true })).toHaveCount(0)
  await expect(page.getByText('Đã áp dụng. Không thể gửi áp dụng lần nữa.')).toHaveCount(0)
})

test('ISOLATED inbox typed reference and legacy fallback use internal routes only', async ({ page }) => {
  const notice = { subject: 'Course assigned', message: 'TEST_ONLY', createdAt: '2026-11-20T02:00:00+07:00', readAt: null, read: false }
  await fixture(page, 'TRAINEE', path => path === '/me/notifications' ? { items: [
    { ...notice, id: 1, referenceType: 'ENROLLMENT', referenceId: 777, context: { url: 'https://evil.invalid' } },
    { ...notice, id: 2, referenceType: null, referenceId: null, context: null },
    { ...notice, id: 3, referenceType: 'COURSE', referenceId: 888, context: null },
  ], total: 3, page: 1, size: 20 } : undefined)
  await page.goto('/barista/notifications')
  const link = page.getByRole('link', { name: 'Mở nội dung liên quan' })
  await expect(link).toHaveCount(1); await expect(link).toHaveAttribute('href', '/barista/learning/777')
  await expect(page.getByText('Thông báo này không có liên kết phù hợp', { exact: false })).toHaveCount(2)
  for (const width of [1440, 768, 390, 360]) {
    await page.setViewportSize({ width, height: 1000 }); expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true)
    await captureEvidence(page, { runId: 'MERGE_20261120', caseId: 'INBOX-REFERENCE', role: 'TRAINEE', routeTemplate: '/barista/notifications', scope: 'ISOLATED_UI', phase: 'after', result: 'PASS', assertion: 'Typed enrollment route; legacy and disallowed course fallback; context URL ignored' })
  }
})

test('ISOLATED close conflict retains note through progress reload; exemption validates reason and refreshes duty', async ({ page }) => {
  let reads = 0, exemptions = 0
  const action = { id: 19, branchAuditId: 1, branchId: 1, description: 'TEST_ONLY corrective action', retrainingRequired: true, employeeIds: [123], status: 'OPEN', obligations: [{ id: 99, employeeId: 123, status: 'PENDING', completed: false, legacy: false, courseId: null, recipeVersionId: null, enrollmentId: null, enrollmentState: null, assignedAt: null, exemptReason: null }] }
  await fixture(page, 'QUALITY_AUDITOR', (path, method) => {
    if (path === '/corrective-actions/19' && method === 'GET') { reads++; return action }
    if (path.endsWith('/retraining-options')) return { correctiveActionId: 19, employeeIds: [123], courses: [] }
    if (path.endsWith('/close')) return { code: 'RULE_VIOLATION', rule: 'RETRAINING_INCOMPLETE', message: 'TEST_ONLY', details: [{ field: 'employeeIds', issue: 'employee 123: NOT_ASSIGNED' }] }
    if (path.endsWith('/exempt')) { exemptions++; return action }
  })
  await page.goto('/quality-auditor/corrective-actions/19')
  await page.getByRole('button', { name: 'Đóng khắc phục', exact: true }).click()
  await page.locator('#note').fill('TEST_ONLY keep this closure draft')
  await page.getByRole('dialog').locator('button[type=submit]').click()
  await expect(page.getByRole('dialog')).toContainText('chưa được giao học lại')
  const priorReads = reads
  await page.getByRole('dialog').getByRole('button', { name: 'Tải lại tiến độ học lại' }).click()
  await expect.poll(() => reads).toBeGreaterThan(priorReads)
  await expect(page.locator('#note')).toHaveValue('TEST_ONLY keep this closure draft')
  page.once('dialog', d => d.accept())
  await page.getByRole('dialog').getByRole('button', { name: 'Đóng', exact: true }).click()
  await page.getByRole('tab', { name: 'Học lại', exact: true }).click()
  await page.getByRole('button', { name: 'Miễn học lại có lý do', exact: true }).click()
  await page.getByRole('dialog').locator('button[type=submit]').click()
  expect(exemptions).toBe(0)
  await page.locator('#reason').fill('TEST_ONLY dedicated employee left')
  await page.getByRole('dialog').locator('button[type=submit]').click()
  await expect(page.getByRole('dialog')).toContainText('Đã ghi nhận miễn học lại')
  expect(exemptions).toBe(1)
})
