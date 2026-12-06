import { test, expect, type Page } from '@playwright/test'
import fs from 'node:fs'
import process from 'node:process'
import { Actors, api, call, dir, submit } from './inventory54.helpers.js'
import type { InventoryView, SalesRecordDto, PagedResult } from '../src/services/backend/contracts.js'

test('K01 fresh branch stock, manual sales and CSV replay share consumption and branch scope', async ({ browser, request }) => {
  test.skip(process.env.E2E_LOGIC_REVIEW !== 'true', 'Explicit owned runtime')
  test.setTimeout(180_000)
  const m = JSON.parse(fs.readFileSync(dir + '/demo-manifest.json', 'utf8'))
  expect(m.api).toBe('http://localhost:5121')
  expect(api).toBe(m.api + '/api/v1')
  expect(m.database).toMatch(/^brewforge_test_[a-f0-9]{32}$/)
  expect(await (await request.get(api + '/system/info')).json()).toMatchObject({ ready: true, environment: 'Testing', database: { appliedScripts: 29 } })
  const actors = new Actors(browser)
  const section = (page: Page, name: string) => page.locator('section').filter({ has: page.getByRole('heading', { name, exact: true }) })
  const read = async () => await call(request, 'branchmgr', '/branch-inventory') as InventoryView
  const counter = (view: InventoryView) => view.lots.filter(x => x.lot.ingredientId === m.drink.IngredientId && x.lot.location === 'COUNTER').reduce((n, x) => n + x.lot.quantity, 0)
  const branchTotal = (view: InventoryView) => view.lots.filter(x => x.lot.ingredientId === m.drink.IngredientId).reduce((n, x) => n + x.lot.quantity, 0)
  const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Ho_Chi_Minh' }).format(new Date())
  try {
    const page = await actors.page('branchmgr')
    const initial = await read()
    // This case requires unused stock/sales; stop rather than replay a partially completed business flow.
    expect(counter(initial)).toBe(0)
    const sales = await call(request, 'branchmgr', `/sales?recipeId=${m.drink.RecipeId}&from=${today}&to=${today}`) as PagedResult<SalesRecordDto>
    expect(sales.items).toHaveLength(0)
    const otherBefore = await call(request, 'branchmgr2', '/branch-inventory') as InventoryView
    await page.goto('/store-manager/branch-inventory')
    const receipt = section(page, 'Nhập hàng theo lô')
    await receipt.getByLabel('Nguyên liệu', { exact: true }).selectOption(String(m.drink.IngredientId))
    await receipt.getByLabel('Hạn dùng (còn dùng trong ngày)').fill('2026-12-10')
    for (const [location, quantity] of [['COUNTER', '2000'], ['STORE', '1000']]) {
      await receipt.getByLabel('Mã lô', { exact: true }).fill('LOGIC-MILK-' + location)
      await receipt.getByLabel('Số lượng nhập').fill(quantity)
      await receipt.getByLabel('Vị trí nhận').selectOption(location)
      const saved = page.waitForResponse(r => r.url() === api + '/branch-inventory/lots' && r.request().method() === 'POST')
      await receipt.getByRole('button', { name: 'Ghi phiếu nhập' }).click()
      expect((await saved).status()).toBe(200)
    }
    await page.goto('/store-manager/sales')
    await page.getByRole('button', { name: 'Thêm mới', exact: true }).click()
    const dialog = page.getByRole('dialog')
    await dialog.locator('[data-field=recipeId] select').selectOption(String(m.drink.RecipeId))
    await dialog.locator('#tradingDate').fill(today)
    await dialog.locator('#cupsSold').fill('10')
    const sale = await submit(page, '/sales', 201)
    expect(counter(await read())).toBe(200)
    await page.reload()
    await page.locator(`[data-record-id="${sale.id}"]`).getByRole('button').click()
    await page.getByRole('button', { name: 'Chỉnh sửa', exact: true }).click()
    await dialog.locator('#cupsSold').fill('11')
    await submit(page, '/sales/' + sale.id, 200, 'PUT')
    expect(counter(await read())).toBe(20)
    await page.goto('/store-manager/branch-inventory')
    await expect(page.getByTestId('serving-' + m.drink.RecipeId)).toContainText('Tạm ngừng')
    const beforeMove = await read()
    const source = beforeMove.lots.find(x => x.lot.ingredientId === m.drink.IngredientId && x.lot.location === 'STORE')!
    const move = section(page, 'Tiếp quầy, hao hụt và điều chuyển')
    await move.getByLabel('Lô nguồn').selectOption(String(source.lot.id))
    await move.getByLabel('Số lượng theo đơn vị cơ sở của lô').fill('1000')
    await move.getByLabel('Lý do', { exact: true }).fill('Tiếp quầy qua UI, giữ tổng tồn chi nhánh')
    const moved = page.waitForResponse(r => r.url() === api + '/branch-inventory/lots/' + source.lot.id + '/replenish' && r.request().method() === 'POST')
    await move.getByRole('button', { name: 'Xác nhận biến động' }).click()
    expect((await moved).status()).toBe(200)
    expect(counter(await read())).toBe(1020)
    expect(branchTotal(await read())).toBe(branchTotal(beforeMove))
    await expect(page.getByTestId('serving-' + m.drink.RecipeId)).toContainText('Phục vụ được')
    await page.goto('/store-manager/sales')
    for (const total of [11, 12, 11]) {
      const csv = `${dir}/stock-total-${total}.csv`
      fs.writeFileSync(csv, `branch_code,drink_code,trading_date,quantity\nB01,${m.drink.RecipeCode},${today},${total}\n`)
      await page.getByRole('button', { name: 'Nhập CSV / XLSX', exact: true }).click()
      await dialog.locator('#upload-file').setInputFiles(csv)
      expect((await submit(page, '/sales/import')).accepted).toBe(1)
      expect(counter(await read())).toBe(1020 + (11 - total) * 180)
    }
    await page.reload()
    const final = await call(request, 'branchmgr', `/sales?recipeId=${m.drink.RecipeId}&from=${today}&to=${today}`) as PagedResult<SalesRecordDto>
    expect(final.items).toHaveLength(1)
    expect(final.items[0].cupsSold).toBe(11)
    const otherAfter = await call(request, 'branchmgr2', '/branch-inventory') as InventoryView
    expect(otherAfter.lots).toEqual(otherBefore.lots)
    expect(otherAfter.entries).toEqual(otherBefore.entries)
    fs.writeFileSync(dir + '/stock-result.json', JSON.stringify({ status: 'PASS_LIVE_UI', values: [2000, 200, 20, 1020], salesId: sale.id, manual: [10, 11], csv: [11, 12, 11], storeToCounterPreservesBranchTotal: true, otherBranchUnchanged: true, singleEffectiveSale: true, F5: true, prerequisite: 'Existing source fixture historically certified LIVE recipe; receipts/sales/correction/movement/import use UI' }, null, 2))
  } finally { await actors.close() }
})
