import { test, expect } from '@playwright/test'
import { call, login } from './inventory54.helpers.js'

test('BA-STOCK-RECEIPT branch manager records a lot and reads it after reload', async ({ browser, request }) => {
  const inventory = await call(request, 'branchmgr', '/branch-inventory')
  const ingredient = inventory.ingredients[0]
  expect(ingredient?.id).toBeTruthy()
  const lotCode = `BA-${Date.now().toString(36)}`
  const context = await browser.newContext(), page = await context.newPage()
  await login(page, 'branchmgr')
  await page.goto('/store-manager/branch-inventory')
  const section = page.locator('section').filter({ has: page.getByRole('heading', { name: 'Nhập hàng theo lô', exact: true }) })
  await section.getByLabel('Nguyên liệu', { exact: true }).selectOption(String(ingredient.id))
  await section.getByLabel('Mã lô', { exact: true }).fill(lotCode)
  await section.getByLabel('Hạn dùng (còn dùng trong ngày)').fill('2027-12-30')
  await section.getByLabel('Số lượng nhập').fill('2')
  await section.getByLabel('Đơn vị nhập').selectOption(ingredient.unit)
  await section.getByLabel('Vị trí nhận').selectOption('STORE')
  const response = page.waitForResponse(r => r.url().endsWith('/branch-inventory/lots') && r.request().method() === 'POST')
  await section.getByRole('button', { name: 'Ghi phiếu nhập', exact: true }).click()
  expect((await response).status()).toBe(200)
  const after = await call(request, 'branchmgr', '/branch-inventory')
  const found = after.lots.find((x: { lot: { lotCode: string } }) => x.lot.lotCode === lotCode)
  expect(found?.lot.quantity).toBe(2)
  await page.reload()
  await expect(page.getByText(lotCode, { exact: false }).first()).toBeVisible()
  await page.getByTestId(`lot-${found.lot.id}`).screenshot({ path: test.info().outputPath('stock-lot-readback.png') })
  const other = await call(request, 'branchmgr2', '/branch-inventory')
  expect(other.lots.some((x: { lot: { lotCode: string } }) => x.lot.lotCode === lotCode)).toBe(false)
  await context.close()
})
