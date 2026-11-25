import { test, expect } from '@playwright/test'
import { isolatedLogin } from './followup-fixtures.js'

test('ISOLATED supported AI draft failure retains input and retries only by explicit submit', async ({ page }) => {
  let attempts = 0
  const writes: string[] = []
  await isolatedLogin(page, 'RD_SPECIALIST', (path, method) => {
    if (method !== 'GET') writes.push(path)
    if (path === '/recipe-versions/901/generate-draft' && method === 'POST') {
      attempts++
      return { __status: 503, __body: { code: 'SERVICE_UNAVAILABLE', message: 'TEST_ONLY provider unavailable', details: [] } }
    }
    if (path === '/recipe-versions/901') return { id: 901, recipeId: 900, versionNo: 1, state: 'DRAFT', isImmutable: false, createdBy: 987, steps: [] }
  })
  await page.goto('/rd-specialist/versions/901')
  await page.getByRole('button', { name: 'Tạo bản nháp AI', exact: true }).click()
  const dialog = page.getByRole('dialog')
  await expect(dialog).toContainText('AI chỉ tạo bản nháp')
  await page.locator('#description').fill('TEST_ONLY synthetic tea idea')
  expect(attempts).toBe(0)
  await dialog.locator('button[type=submit]').click()
  await expect(dialog.locator('.error-box').first()).toBeVisible()
  await expect(page.locator('#description')).toHaveValue('TEST_ONLY synthetic tea idea')
  expect(attempts).toBe(1)
  for (const width of [1440,768,390,360]) {
    await page.setViewportSize({ width, height: 1000 })
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width + 1)
  }
  await dialog.locator('button[type=submit]').click()
  await expect.poll(() => attempts).toBe(2)
  expect(writes).toEqual(['/recipe-versions/901/generate-draft', '/recipe-versions/901/generate-draft'])
})
