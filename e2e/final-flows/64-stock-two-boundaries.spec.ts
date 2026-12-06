import { test, expect } from '@playwright/test'
import fs from 'node:fs'
import process from 'node:process'
import { Actors, api } from './harness.js'

test('RETEST stock actual API reconciles two supported dated counts, conversions and sales with independent arithmetic', async ({ browser }, info) => {
  test.skip(process.env.E2E_USE_ISOLATED_HOST !== 'true', 'Isolated DB only; synthetic dated business inputs, not elapsed-time observation')
  const s = JSON.parse(fs.readFileSync(process.env.E2E_PRODUCT_LEDGER!, 'utf8'))
  const prefix = process.env.E2E_OPERATIONS_PREFIX || 'operations'
  const prior = JSON.parse(fs.readFileSync('e2e-private/' + prefix + '-stock-20261125.json', 'utf8'))
  expect(prior.receiptId).toBeGreaterThan(0) // Spec53 created exactly100g received today on this owned ingredient.
  const actors = new Actors(browser, String(info.project.use.baseURL), process.env.E2E_PRODUCT_OPERATIONS)
  try {
    const manager = await actors.login('BRANCH_MANAGER')
    const vietnam = Date.now() + 7 * 3600_000
    const today = new Date(vietnam).toISOString().slice(0,10), yesterday = new Date(vietnam - 86400_000).toISOString().slice(0,10)
    const opening = await api(manager, 'Stock.Count', {}, { ingredientId: s.ids.ingredient, quantity: 1, unit: 'kg', countedOn: yesterday }); expect(opening.ok).toBe(true)
    const excluded = await api(manager, 'Stock.Receive', {}, { ingredientId: s.ids.ingredient, quantity: 99, unit: 'g', receivedOn: yesterday }); expect(excluded.ok).toBe(true)
    const receipt = await api(manager, 'Stock.Receive', {}, { ingredientId: s.ids.ingredient, quantity: .05, unit: 'kg', receivedOn: today }); expect(receipt.ok).toBe(true)
    const closing = await api(manager, 'Stock.Count', {}, { ingredientId: s.ids.ingredient, quantity: 1146.7, unit: 'g', countedOn: today }); expect(closing.ok).toBe(true)
    const sales = await api(manager, 'Sales.List', {}, undefined, { branchId: s.ids.branch, recipeId: s.ids.recipe, from: today, to: today })
    expect((sales.data.items as { cupsSold: number }[]).map(row => row.cupsSold)).toEqual([3])
    const report = await api(manager, 'Stock.LossReport', {}, undefined, { from: yesterday, to: today }); expect(report.ok).toBe(true)
    const line = (report.data.lines as Record<string, unknown>[]).find(row => row.ingredientId === s.ids.ingredient)!
    // Expected values computed from the deliberately entered facts:1kg+100g+0.05kg−1146.7g;
    // 3cups × the owned recipe's1g/cup. The99g on opening date is outside(open,close].
    expect(line.openingStock).toBe(1000); expect(line.received).toBe(150); expect(line.closingStock).toBe(1146.7)
    expect(line.actualUsed).toBe(3.3); expect(line.theoreticalUsed).toBe(3); expect(line.loss).toBe(.3); expect(line.variancePct).toBe(10); expect(line.flagged).toBe(true)
    expect(line.openingCountedOn).toBe(yesterday); expect(line.closingCountedOn).toBe(today)
    const sameBoundary = await api(manager, 'Stock.LossReport', {}, undefined, { from: yesterday, to: yesterday }); expect(sameBoundary.ok).toBe(true)
    expect((sameBoundary.data.lines as { ingredientId: number }[]).some(row => row.ingredientId === s.ids.ingredient)).toBe(false)
    const future = new Date(vietnam + 86400_000).toISOString().slice(0,10)
    expect((await api(manager, 'Stock.Count', {}, { ingredientId: s.ids.ingredient, quantity: 10, unit: 'g', countedOn: future })).status).toBe(400)
    fs.writeFileSync('e2e-private/' + prefix + '-stock-boundaries-20261125.json', JSON.stringify({ result: 'PASS_ISOLATED', execution: 'actual HTTP and PostgreSQL; contract-supported synthetic dated counts, not overnight observation', ingredientId: s.ids.ingredient, openingId: opening.data.id, closingId: closing.data.id, receiptId: receipt.data.id, excludedReceiptId: excluded.data.id, priorReceiptId: prior.receiptId, openingDate: yesterday, closingDate: today, expected: { opening: 1000, received: 150, closing: 1146.7, actual: 3.3, theoretical: 3, loss: .3, variance: 10 }, actual: line, remaining: ['FE has no stock screen', 'no claim of physically observed overnight stock'] }, null, 2))
  } finally { await actors.close() }
})
