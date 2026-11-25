import { test, expect } from '@playwright/test'
import { isolatedLogin } from './followup-fixtures.js'

test('ISOLATED audit cannot save while evidence upload is pending; cancel preserves the draft', async ({ page }) => {
  await isolatedLogin(page, 'QUALITY_AUDITOR', () => undefined)
  await page.goto('/quality-auditor/branch-audits')
  await page.getByRole('button', { name: 'Thêm mới', exact: true }).click()
  await page.getByRole('button', { name: 'Thêm checklist', exact: true }).click()
  await page.locator('[data-field="items[0].criterion"] input').fill('TEST_ONLY preserve draft')
  let uploads = 0, release: (() => void) | undefined
  await page.route('**/api/v1/branch-audits/evidence', async route => {
    uploads++
    await new Promise<void>(resolve => { release = resolve })
    await route.abort().catch(() => {})
  })
  // A valid generated PNG fixture; this test deliberately holds/fails transport, not fake upload success.
  const image = await page.evaluate(() => { const c = document.createElement('canvas'); c.width = 16; c.height = 16; c.getContext('2d')!.fillRect(0,0,16,16); return c.toDataURL('image/png').split(',')[1] })
  await page.getByLabel('Chọn ảnh minh chứng', { exact: true }).setInputFiles({ name: 'technical.png', mimeType: 'image/png', buffer: Buffer.from(image, 'base64') })
  await page.getByRole('button', { name: 'Tải ảnh & gắn minh chứng', exact: true }).evaluate(button => { (button as HTMLButtonElement).click(); (button as HTMLButtonElement).click() })
  await expect.poll(() => uploads).toBe(1)
  await expect(page.getByRole('dialog').locator('button[type=submit]')).toBeDisabled()
  await page.getByRole('button', { name: 'Hủy tải ảnh', exact: true }).click()
  release?.()
  await expect(page.getByLabel('Đường dẫn ảnh minh chứng', { exact: true })).toHaveValue('')
  await expect(page.locator('input[value="TEST_ONLY preserve draft"]')).toHaveCount(1)
  await expect(page.getByRole('dialog').locator('button[type=submit]')).toBeEnabled()
})

test('ISOLATED evidence validates file content and keeps all pending uploads in the save gate', async ({ page }) => {
  await isolatedLogin(page, 'QUALITY_AUDITOR', () => undefined)
  await page.goto('/quality-auditor/branch-audits')
  await page.getByRole('button', { name: 'Thêm mới', exact: true }).click()
  await page.getByRole('button', { name: 'Thêm checklist', exact: true }).click()
  const first = page.locator('[data-field="items[0].evidenceUrl"]')
  let uploads = 0
  const releases: (() => void)[] = []
  await page.route('**/api/v1/branch-audits/evidence', async route => {
    uploads++
    await new Promise<void>(resolve => releases.push(resolve))
    await route.abort().catch(() => {})
  })
  for (const buffer of [Buffer.alloc(0), Buffer.from('text disguised as PNG'), Buffer.alloc(5 * 1024 * 1024 + 1)]) {
    await first.getByLabel('Chọn ảnh minh chứng', { exact: true }).setInputFiles({ name: 'invalid.png', mimeType: 'image/png', buffer })
    await first.getByRole('button', { name: 'Tải ảnh & gắn minh chứng', exact: true }).click()
    await expect(first.getByRole('alert')).toBeVisible()
    await expect(first.getByRole('alert')).toContainText(buffer.length === 0 || buffer.length > 5 * 1024 * 1024 ? 'Chọn ảnh JPG/PNG/WEBP không rỗng, tối đa 5 MB.' : 'Nội dung ảnh không khớp loại tệp.')
    expect(uploads).toBe(0)
  }
  await page.getByRole('button', { name: 'Thêm checklist', exact: true }).click()
  const image = await page.evaluate(() => { const c = document.createElement('canvas'); c.width = 16; c.height = 16; return c.toDataURL('image/png').split(',')[1] })
  for (const index of [0, 1]) {
    const field = page.locator(`[data-field="items[${index}].evidenceUrl"]`)
    await field.getByLabel('Chọn ảnh minh chứng', { exact: true }).setInputFiles({ name: 'technical.png', mimeType: 'image/png', buffer: Buffer.from(image, 'base64') })
    await field.getByRole('button', { name: 'Tải ảnh & gắn minh chứng', exact: true }).click()
  }
  await expect.poll(() => uploads).toBe(2)
  const save = page.getByRole('dialog').locator('button[type=submit]')
  await expect(save).toBeDisabled()
  await first.getByRole('button', { name: 'Hủy tải ảnh', exact: true }).click()
  await expect(save).toBeDisabled()
  await page.locator('[data-field="items[1].evidenceUrl"]').getByRole('button', { name: 'Hủy tải ảnh', exact: true }).click()
  releases.forEach(release => release())
  await expect(save).toBeEnabled()
  await expect(page.getByLabel('Đường dẫn ảnh minh chứng', { exact: true }).first()).toHaveValue('')
})
