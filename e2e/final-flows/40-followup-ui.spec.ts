import { test, expect } from '@playwright/test'
import process from 'node:process'
import { isolatedLogin } from './followup-fixtures.js'
import { captureEvidence } from '../helpers/evidence.js'
const before = process.env.FOLLOWUP_PHASE === 'before'
const phase = before ? 'before' : 'after', result = before ? 'REPRODUCED' : 'PASS'

test('FOLLOWUP FE prerequisite conflict names required group and preserves draft on reload', async ({ page }) => {
  let assignments = 0, satisfied = false
  await isolatedLogin(page, 'TRAINING_MANAGER', (path, method) => {
    if (path === '/courses') return { items: [{ id: 111, title: 'TEST_ONLY equipment', courseType: 'EQUIPMENT', state: 'PUBLISHED' }], total: 1, page: 1, size: 20 }
    if (path === '/branches') return { items: [{ id: 1, name: 'TEST_ONLY branch', branchCode: 'TEST_ONLY', status: 'ACTIVE' }], total: 1, page: 1, size: 20 }
    if (path === '/users/lookup') return { items: [{ id: 123, fullName: 'TEST_ONLY learner', username: 'TEST_ONLY_u', role: 'TRAINEE', branchId: 1, active: true }], total: 1, page: 1, size: 20 }
    if (path === '/assignments' && method === 'POST') { assignments++; return satisfied ? { enrollmentIds: [777], alreadyEnrolled: [], skipped: [] } : { code: 'RULE_VIOLATION', rule: 'PREREQUISITE', message: 'TEST_ONLY', details: [{ field: 'traineeIds', issue: 'user 123 has not passed a INDUCTION course' }] } }
  })
  await page.goto('/training-manager/assignments'); await page.getByRole('button', { name: 'Thêm mới', exact: true }).click()
  const dialog = page.getByRole('dialog')
  await dialog.getByLabel('Khóa học', { exact: true }).selectOption('111'); await dialog.getByLabel('Chi nhánh', { exact: true }).selectOption('1')
  await dialog.getByRole('checkbox', { name: /TEST_ONLY learner/ }).check()
  await page.locator('#reason').fill('TEST_ONLY preserve assignment note')
  page.once('dialog', d => d.accept()); await dialog.locator('button[type=submit]').click()
  await expect(dialog).toContainText('Nhân viên chưa đạt nhóm khóa học tiên quyết')
  if (before) { await expect(dialog).not.toContainText('nhóm Hội nhập'); await expect(dialog.getByRole('button', { name: 'Tải lại điều kiện giao học' })).toHaveCount(0) }
  else {
    await expect(dialog).toContainText('nhóm Hội nhập')
    await dialog.getByRole('button', { name: 'Tải lại điều kiện giao học' }).click()
    await expect(page.locator('#reason')).toHaveValue('TEST_ONLY preserve assignment note'); expect(assignments).toBe(1)
  }
  for (const width of [1440, 768, 390, 360]) {
    await page.setViewportSize({ width, height: 1000 }); expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true)
    await captureEvidence(page, { runId: 'FOLLOWUP_20261120_UI', caseId: 'PREREQUISITE', role: 'TRAINING_MANAGER', routeTemplate: '/training-manager/assignments', scope: 'ISOLATED_UI', phase, result, assertion: before ? '409 hides the required group and offers no refresh while keeping form' : '409 identifies prerequisite group; explicit refresh retains note/selection and never replays POST' })
  }
  if (!before) {
    // Fixture upstream state changes, representing a completed prerequisite in another session.
    // This checks FE recovery only, not a live certificate/assignment lifecycle.
    satisfied = true
    await dialog.getByRole('button', { name: 'Tải lại điều kiện giao học' }).click(); expect(assignments).toBe(1)
    await expect(page.locator('#reason')).toHaveValue('TEST_ONLY preserve assignment note')
    page.once('dialog', d => d.accept()); await dialog.locator('button[type=submit]').click()
    await expect(dialog.getByRole('status')).toContainText('Giao mới: 1'); expect(assignments).toBe(2)
  }
})

test('FOLLOWUP isolated configured bulk receipt distinguishes new, existing and prerequisite skip', async ({ page }) => {
  test.skip(before, 'Regression after fixes; not a before screenshot')
  await isolatedLogin(page, 'TRAINING_MANAGER', (path, method) => {
    if (path === '/courses') return { items: [{ id: 111, title: 'TEST_ONLY equipment', courseType: 'EQUIPMENT', state: 'PUBLISHED' }], total: 1 }
    if (path === '/branches') return { items: [{ id: 1, name: 'TEST_ONLY branch', status: 'ACTIVE' }], total: 1 }
    if (path === '/users/lookup') return { items: [{ id: 123, fullName: 'TEST_ONLY already', active: true }, { id: 124, fullName: 'TEST_ONLY prerequisite', active: true }], total: 3 }
    if (path === '/assignments' && method === 'POST') return { enrollmentIds: [777], alreadyEnrolled: [123], skipped: [{ userId: 124, reason: 'PREREQUISITE' }] }
  })
  await page.goto('/training-manager/assignments'); await page.getByRole('button', { name: 'Thêm mới', exact: true }).click()
  const dialog = page.getByRole('dialog')
  await dialog.getByLabel('Khóa học', { exact: true }).selectOption('111'); await dialog.getByLabel('Chi nhánh', { exact: true }).selectOption('1'); await page.locator('#allTrainees').selectOption('true')
  page.once('dialog', d => d.accept()); await dialog.locator('button[type=submit]').click()
  await expect(dialog.getByRole('status')).toContainText('Giao mới: 1'); await expect(dialog.getByRole('status')).toContainText('Đã có đăng ký: 1'); await expect(dialog.getByRole('status')).toContainText('Bỏ qua: 1')
  await expect(dialog).toContainText('Thiếu khóa tiên quyết')
})

test('FOLLOWUP isolated legacy shared cycle uses server completion and exemption stays distinct', async ({ page }) => {
  test.skip(before, 'Actual source/domain and DTO regression after fixes')
  const duty = { id: 1, employeeId: 123, legacy: true, courseId: 111, recipeVersionId: 211, enrollmentId: 777, enrollmentState: 'PASSED', assignedAt: '2026-11-20T00:00:00Z' }
  await isolatedLogin(page, 'QUALITY_AUDITOR', path => /^\/corrective-actions\/(19|20)$/.test(path) ? { id: Number(path.split('/').at(-1)), branchId: 1, retrainingRequired: true, employeeIds: [123], status: 'OPEN', obligations: [path.endsWith('/19') ? { ...duty, status: 'ASSIGNED', completed: true } : { ...duty, status: 'ASSIGNED', completed: false }, { ...duty, id: 2, employeeId: 124, status: 'EXEMPTED', completed: true, exemptReason: 'TEST_ONLY employee left' }] } : undefined)
  await page.goto('/quality-auditor/corrective-actions/19?section=retraining'); await page.getByRole('tab', { name: 'Học lại', exact: true }).click(); await expect(page.getByText('Đã đạt nghĩa vụ học lại', { exact: true })).toBeVisible(); await expect(page.getByText('Đã miễn học lại', { exact: true })).toBeVisible()
  await page.goto('/quality-auditor/corrective-actions/20?section=retraining'); await page.getByRole('tab', { name: 'Học lại', exact: true }).click(); await expect(page.getByText('Chưa đạt lần học lại được giao', { exact: true })).toBeVisible(); await expect(page.getByText('Đã đạt nghĩa vụ học lại', { exact: true })).toHaveCount(0)
})

for (const state of ['OPEN', 'CLOSED']) test('FOLLOWUP FE legacy history does not invent retraining duty ' + state, async ({ page }) => {
  const required = state === 'CLOSED'
  await isolatedLogin(page, 'QUALITY_AUDITOR', path => path === '/corrective-actions/19' ? { id: 19, branchId: 1, branchAuditId: 1, description: 'TEST_ONLY historical action', retrainingRequired: required, employeeIds: [], status: state, createdAt: '2026-11-03T00:00:00Z', obligations: [] } : undefined)
  await page.goto('/quality-auditor/corrective-actions/19?section=retraining'); await page.getByRole('tab', { name: 'Học lại', exact: true }).click()
  if (before) await expect(page.getByText('Với yêu cầu cũ còn mở', { exact: false })).toBeVisible()
  else {
    await expect(page.getByText('Với yêu cầu cũ còn mở', { exact: false })).toHaveCount(0)
    await expect(page.getByText(required ? 'Yêu cầu đã đóng trước khi ghi nhận nghĩa vụ học lại.' : 'Yêu cầu này không yêu cầu học lại.', { exact: false })).toBeVisible()
  }
  for (const width of [1440, 768, 390, 360]) {
    await page.setViewportSize({ width, height: 1000 }); expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true)
    await captureEvidence(page, { runId: 'FOLLOWUP_20261120_UI', caseId: 'LEGACY-' + state, role: 'QUALITY_AUDITOR', routeTemplate: '/quality-auditor/corrective-actions/:id', scope: 'ISOLATED_UI', phase, result, assertion: before ? 'Historical/no-retraining action misleadingly asks for reconciliation before close' : 'No invented duty for non-required/closed history; no exemption or assignment offered' })
  }
})

test('FOLLOWUP isolated impact temporary write timeout never automatically retries or analyses', async ({ page }) => {
  test.skip(before, 'Temporary failure regression, no before artifact')
  const runId = 'b'.repeat(32); let writes = 0, analyses = 0
  await isolatedLogin(page, 'RD_MANAGER', (path, method) => {
    if (path.endsWith('/commit') && method === 'POST') { writes++; return { __abort: true } }
    if (path === '/impact-analysis' && method === 'POST') analyses++
    if (path === '/impact-analysis/' + runId) return { runId, committed: false, trigger: { entityType: 'Ingredient', entityId: 1 }, affected: { recipeVersions: [], courses: [], certificates: [], liveBranches: [] } }
  })
  await page.goto('/rd-manager/impact/' + runId); await page.getByRole('button', { name: 'Áp dụng ảnh hưởng', exact: true }).click(); await page.getByRole('dialog').locator('button[type=submit]').click()
  await expect(page.getByRole('dialog')).toContainText('Chưa xác nhận được kết quả')
  expect(writes).toBe(1); expect(analyses).toBe(0); await expect(page.getByRole('dialog')).toBeVisible()
})
