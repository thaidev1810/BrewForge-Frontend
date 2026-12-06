import { test, expect } from '@playwright/test'
import process from 'node:process'
import { isolatedLogin } from './followup-fixtures.js'
import { captureEvidence } from '../helpers/evidence.js'
const before = process.env.PRODUCT_POLICY_PHASE === 'before'

test('PRODUCT policy learning path makes induction independent without changing other gates', async ({ page }) => {
  await isolatedLogin(page, 'TRAINEE', path => path === '/me/learning-path' ? { userId: 987, fullName: 'TEST_ONLY', role: 'TRAINEE', branchId: 1, stages: [
    { courseType: 'PRODUCT', prerequisiteType: null, regulationId: 2, dueDays: 14, blocked: false, courses: [{ courseId: 101, title: 'TEST_ONLY direct product', status: 'ENROLLED', enrollmentId: 701, enrollmentState: 'ASSIGNED', recipeVersionId: 201 }] },
    { courseType: 'INDUCTION', prerequisiteType: null, regulationId: 1, dueDays: 7, blocked: false, courses: [] },
    { courseType: 'RECERTIFICATION', prerequisiteType: 'EQUIPMENT', regulationId: 4, dueDays: 7, blocked: true, courses: [{ courseId: 103, title: 'TEST_ONLY other prerequisite', status: 'BLOCKED', enrollmentId: null }] },
  ] } : undefined)
  await page.goto('/barista/learning-path')
  await expect(page.locator('a[href="/barista/learning/701"]')).toBeVisible()
  if (before) await expect(page.getByText('Hoàn thành khóa tiên quyết để mở giai đoạn tiếp theo.', { exact: false })).toBeVisible()
  else { await expect(page.getByText('Khóa pha chế có thể học trực tiếp, không cần hoàn thành khóa hội nhập trước.', { exact: false })).toBeVisible(); await expect(page.getByText('Hoàn thành khóa tiên quyết để mở giai đoạn tiếp theo.', { exact: false })).toHaveCount(0) }
  await expect(page.locator('a[href*="/learning/103"]')).toHaveCount(0)
  for (const width of [1440, 768, 390, 360]) {
    await page.setViewportSize({ width, height: 1000 }); expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true)
    await captureEvidence(page, { runId: 'PRODUCT_DIRECT_20261120_UI', caseId: 'PATH', role: 'TRAINEE', routeTemplate: '/barista/learning-path', scope: 'ISOLATED_UI', phase: before ? 'before' : 'after', result: before ? 'REPRODUCED' : 'PASS', assertion: before ? 'Generic sequential prerequisite guidance does not explain independent PRODUCT and INDUCTION' : 'PRODUCT direct notice; INDUCTION retained; unrelated equipment prerequisite still blocks' })
  }
})

test('PRODUCT conflicting server induction configuration is reported without fake unlock', async ({ page }) => {
  await isolatedLogin(page, 'TRAINEE', path => path === '/me/learning-path' ? { userId: 987, fullName: 'TEST_ONLY', role: 'TRAINEE', branchId: 1, stages: [
    { courseType: 'PRODUCT', prerequisiteType: 'INDUCTION', regulationId: 2, dueDays: 14, blocked: true, courses: [{ courseId: 101, title: 'TEST_ONLY conflicting product', status: 'BLOCKED', enrollmentId: null }] },
    { courseType: 'INDUCTION', prerequisiteType: null, regulationId: 1, dueDays: 7, blocked: false, courses: [{ courseId: 104, title: 'TEST_ONLY independent induction', status: 'ENROLLED', enrollmentId: 704, enrollmentState: 'ASSIGNED' }] },
  ] } : undefined)
  await page.goto('/barista/learning-path')
  await page.locator('details').filter({ has: page.locator('summary', { hasText: 'Sản phẩm' }) }).locator('summary').first().click()
  await expect(page.getByText('Thiết lập khóa pha chế đang yêu cầu hội nhập', { exact: false })).toBeVisible()
  await expect(page.locator('a[href*="/learning/101"]')).toHaveCount(0)
  await expect(page.locator('a[href="/barista/learning/704"]')).toBeVisible()
})
