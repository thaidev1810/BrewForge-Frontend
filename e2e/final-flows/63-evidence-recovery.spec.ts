import { test, expect } from '@playwright/test'
import { isolatedLogin } from './followup-fixtures.js'

test('ISOLATED evidence network error retries only explicitly; failed audit save keeps uploaded URL and edited draft', async ({ page }) => {
  let uploads = 0
  await isolatedLogin(page, 'QUALITY_AUDITOR', (path, method) => {
    if (path === '/branches') return { items: [{ id: 1, name: 'TEST_ONLY branch', branchCode: 'TEST_ONLY' }], total: 1, page: 1, size: 100 }
    if (path === '/recipes') return { items: [{ id: 2, name: 'TEST_ONLY recipe', recipeCode: 'TEST_ONLY' }], total: 1, page: 1, size: 100 }
    if (path === '/recipes/2/versions') return [{ id: 3, versionNo: 1, state: 'RELEASED' }]
    if (path === '/branch-audits' && method === 'POST') return { code: 'CONFLICT', rule: 'TEST_ONLY_SAVE_FAILURE', message: 'TEST_ONLY save conflict', details: [] }
  })
  await page.goto('/quality-auditor/branch-audits')
  await page.getByRole('button', { name: 'Thêm mới', exact: true }).click()
  await page.getByRole('dialog').getByRole('combobox', { name: 'Chi nhánh', exact: true }).selectOption('1')
  await page.getByLabel('Chọn công thức để xem phiên bản', { exact: true }).selectOption('2')
  await page.getByRole('dialog').getByRole('combobox', { name: 'Phiên bản SOP', exact: true }).selectOption('3')
  await page.getByRole('button', { name: 'Thêm checklist', exact: true }).click()
  await page.locator('[data-field="items[0].criterion"] input').fill('TEST_ONLY original draft')
  await page.locator('[id="items[0].passed"]').selectOption('false')
  await page.locator('[id="items[0].critical"]').selectOption('false')
  await page.locator('#retrainingRequired').selectOption('false')
  const image = await page.evaluate(() => { const c = document.createElement('canvas'); c.width = 16; c.height = 16; return c.toDataURL('image/png').split(',')[1] })
  await page.getByLabel('Chọn ảnh minh chứng', { exact: true }).setInputFiles({ name: 'technical.png', mimeType: 'image/png', buffer: Buffer.from(image, 'base64') })
  let release: (() => void) | undefined
  const url = '/api/v1/branch-audits/evidence/2026/11/00000000000000000000000000000000.png'
  // Explicit adapter regression, not a claim about an actual upload/provider.
  await page.route('**/api/v1/branch-audits/evidence', async route => {
    uploads++
    if (uploads === 1) return route.abort('failed')
    await new Promise<void>(resolve => { release = resolve })
    await route.fulfill({ status: 201, contentType: 'application/json', body: JSON.stringify({ key: 'TEST_ONLY', url, sizeBytes: 100 }) })
  })
  await page.getByRole('button', { name: 'Tải ảnh & gắn minh chứng', exact: true }).click()
  await expect(page.getByRole('alert').first()).toBeVisible(); expect(uploads).toBe(1)
  await page.getByRole('button', { name: 'Tải ảnh & gắn minh chứng', exact: true }).click()
  await expect.poll(() => uploads).toBe(2)
  await page.locator('[data-field="items[0].criterion"] input').fill('TEST_ONLY edited while pending')
  release?.()
  await expect(page.getByLabel('Đường dẫn ảnh minh chứng', { exact: true })).toHaveValue(url)
  await expect(page.locator('[data-field="items[0].criterion"] input')).toHaveValue('TEST_ONLY edited while pending')
  const saving = page.waitForResponse(r => r.request().method() === 'POST' && new URL(r.url()).pathname.endsWith('/branch-audits'))
  await page.getByRole('dialog').locator('button[type=submit]').click(); await saving
  await expect(page.getByRole('dialog')).toBeVisible()
  await expect(page.getByLabel('Đường dẫn ảnh minh chứng', { exact: true })).toHaveValue(url)
  await expect(page.locator('[data-field="items[0].criterion"] input')).toHaveValue('TEST_ONLY edited while pending')
  expect(uploads).toBe(2)
})
