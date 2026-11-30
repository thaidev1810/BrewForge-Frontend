import { test, expect } from '@playwright/test'
import fs from 'node:fs'
import { Actors, call, dir, fill, submit } from './inventory54.helpers.js'

test('K06 repeat current total and corrections then close the daily count and verify the exact two-boundary report', async ({ browser, request }) => {
  test.skip(process.env.E2E_FULL_UI !== 'true', 'Owned historical stock fixture only')
  test.setTimeout(120000)
  const f = JSON.parse(fs.readFileSync(dir + '/ui-fixture.json', 'utf8'))
  const original = JSON.parse(fs.readFileSync(dir + '/case-K03-fresh-historical.json', 'utf8'))
  const ingredientId = original.readback.ingredientId, id = f.learners.W05a.sessionId
  const actors = new Actors(browser)
  try {
    const trainer = await actors.page('trainer'), manager = await actors.page('branchmgr')
    const balance = async () => (await call(request, 'branchmgr', '/branch-inventory')).lots.filter((x: { lot: { ingredientId: number; location: string } }) => x.lot.ingredientId === ingredientId && x.lot.location === 'COUNTER').reduce((n: number, x: { lot: { quantity: number } }) => n + x.lot.quantity, 0)
    expect(await balance()).toBe(1070)
    const sales = await call(request, 'branchmgr', '/sales?recipeId=' + original.readback.recipeId + '&size=100')
    await trainer.goto('/trainer/workshops?session=' + id)
    const form = trainer.locator('form').filter({ has: trainer.getByRole('heading', { name: 'Xác nhận tổng nguyên liệu thực dùng (không tính doanh số)', exact: true }) })
    await form.getByLabel('Nguyên liệu thực dùng', { exact: true }).selectOption(String(ingredientId))
    await form.getByLabel('Lý do ghi / chỉnh tổng').fill('Owned resumed total: replay and correction; original receipt/count period retained.')
    const readbacks = []
    for (const [total, expected] of [[150, 1070], [200, 1020], [200, 1020], [150, 1070]]) {
      await form.getByLabel('Tổng lượng thực dùng theo đơn vị cơ sở').fill(String(total))
      const response = trainer.waitForResponse(r => r.url().endsWith(`/workshops/${id}/usage`) && r.request().method() === 'PUT')
      await form.getByRole('button', { name: 'Lưu tổng thực dùng', exact: true }).click(); expect((await response).status()).toBe(204)
      const physical = await balance(); expect(physical).toBe(expected); readbacks.push({ total, physical })
    }
    expect(await call(request, 'branchmgr', '/sales?recipeId=' + original.readback.recipeId + '&size=100')).toEqual(sales)
    await manager.goto('/store-manager/branch-inventory')
    const period = manager.locator('section').filter({ has: manager.getByRole('heading', { name: 'Kiểm kê và đối soát hai mốc', exact: true }) })
    await period.getByRole('button', { name: 'Ghi biên bản kiểm kê theo ngày', exact: true }).click()
    const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Ho_Chi_Minh' }).format(new Date())
    await fill(manager, { ingredientId: String(ingredientId), quantity: '1070', unit: 'ml', countedOn: today })
    const closing = await submit(manager, '/stock/counts', 201)
    await period.getByLabel('Mốc kiểm kê đầu').fill(original.actual.openingCountedOn)
    await period.getByLabel('Mốc kiểm kê cuối').fill(today)
    const response = manager.waitForResponse(r => r.url().includes('/stock/loss-report?'))
    await period.getByRole('button', { name: 'Xem đối soát hai mốc', exact: true }).click()
    const report = await (await response).json(), row = report.lines.find((r: { ingredientId: number }) => r.ingredientId === ingredientId)
    expect(row).toMatchObject({ openingStock: 650, received: 1000, closingStock: 1070, actualUsed: 580, theoreticalUsed: 320, workshopUsed: 150, declaredWaste: 100, loss: 10 })
    while (await period.locator('details:not([open]) > summary').count()) await period.locator('details:not([open]) > summary').first().click()
    await expect(period.getByText('580', { exact: true }).first()).toBeVisible()
    fs.writeFileSync(dir + '/case-K06-fresh.json', JSON.stringify({ status: 'PASS_LIVE_UI', originalSequence: 'The initial run already asserted 1220→1020→1020→1070 but used an incorrect report date and a per-lot count. This run repeats and corrects the retained total, records the separate daily closing count and uses the recorded opening date.', readbacks, closing, report: row, salesUnchanged: true }, null, 2))
  } finally { await actors.close() }
})
