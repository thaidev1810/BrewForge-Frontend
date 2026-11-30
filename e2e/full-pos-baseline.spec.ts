import { test, expect } from '@playwright/test'
import fs from 'node:fs'
import { Actors, call, dir, fill, submit } from './inventory54.helpers.js'

test('prepare a current-day owned branch C sale for the real committed-response-loss regression', async ({ browser, request }) => {
  test.skip(process.env.E2E_FULL_UI !== 'true', 'Owned full-run branch only')
  const m = JSON.parse(fs.readFileSync(dir + '/demo-manifest.json', 'utf8'))
  const manager = JSON.parse(fs.readFileSync(dir + '/branchC-manager.json', 'utf8')).username
  const user = await call(request, manager, '/auth/me'); expect(user.branchId).toBe(3)
  const date = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Ho_Chi_Minh' }).format(new Date())
  const ingredient = await call(request, 'rdspec', '/ingredients/' + m.drink.IngredientId)
  const key = 'response-loss-' + Date.now().toString(36)
  await call(request, manager, '/branch-inventory/lots', 'POST', { ingredientId: ingredient.id, lotCode: key, receivedOn: date, expiresOn: new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10), location: 'COUNTER', quantity: 1000, unit: ingredient.unit, commandKey: key })
  let sales = await call(request, manager, `/sales?recipeId=${m.drink.RecipeId}&from=${date}&to=${date}`)
  const actors = new Actors(browser)
  try {
    if (!sales.items.length) { const p = await actors.page(manager); await p.goto('/store-manager/sales'); await p.getByRole('button', { name: 'Thêm mới', exact: true }).click(); await fill(p, { recipeId: String(m.drink.RecipeId), tradingDate: date, cupsSold: '1' }); await submit(p, '/sales', 201); sales = await call(request, manager, `/sales?recipeId=${m.drink.RecipeId}&from=${date}&to=${date}`) }
    expect(sales.items).toHaveLength(1)
    fs.writeFileSync(dir + '/pos-loss-baseline.json', JSON.stringify({ readback: { sale: sales.items[0] }, setup: 'Official receipt API for current usable stock; actual UI sale if absent. No certificate, gate, timestamp or response altered.' }, null, 2))
  } finally { await actors.close() }
})
