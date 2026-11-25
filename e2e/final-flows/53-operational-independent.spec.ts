import { test, expect } from '@playwright/test'
import fs from 'node:fs'
import process from 'node:process'
import { Actors, api } from './harness.js'

test('OPERATIONS stock receipts counts and scoped read reports use actual HTTP', async ({ browser }, info) => {
  test.skip(process.env.E2E_USE_ISOLATED_HOST !== 'true', 'Dedicated operational test database only')
  const s = JSON.parse(fs.readFileSync(process.env.E2E_PRODUCT_LEDGER!, 'utf8'))
  const actors = new Actors(browser, String(info.project.use.baseURL), process.env.E2E_PRODUCT_OPERATIONS)
  try {
    const manager = await actors.login('BRANCH_MANAGER'), admin = await actors.login('ADMIN')
    const today = new Date(Date.now() + 7 * 3600_000).toISOString().slice(0, 10)
    const body = { ingredientId: s.ids.ingredient, quantity: 100, unit: 'g', receivedOn: today }
    const receipt = await api(manager, 'Stock.Receive', {}, body)
    expect(receipt.ok).toBe(true); expect(receipt.data.branchId).toBe(s.ids.branch)
    expect((await api(manager, 'Stock.Receive', {}, { ...body, quantity: -1 })).status).toBe(400)
    expect((await api(manager, 'Stock.Receive', {}, { ...body, unit: 'ml' })).status).toBe(400)
    expect((await api(admin, 'Stock.Receive', {}, body)).status).toBe(403)
    const count = await api(manager, 'Stock.Count', {}, { ingredientId: s.ids.ingredient, quantity: 80, unit: 'g', countedOn: today })
    expect(count.ok).toBe(true)
    const report = await api(manager, 'Stock.LossReport', {}, undefined, { branchId: s.ids.branch, from: today, to: today })
    expect(report.ok).toBe(true); expect(report.data.branchId).toBe(s.ids.branch)
    // One real count cannot prove a two-boundary stock loss calculation.
    const confined = await api(manager, 'Stock.LossReport', {}, undefined, { branchId: 999999, from: today, to: today }); expect(confined.ok).toBe(true); expect(confined.data.branchId).toBe(s.ids.branch)
    fs.writeFileSync('e2e-private/' + (process.env.E2E_OPERATIONS_PREFIX || 'operations') + '-stock-20261125.json', JSON.stringify({ receiptId: receipt.data.id, countId: count.data.id, status: 'PASS_ISOLATED', execution: 'actual HTTP with isolated PostgreSQL', assertions: ['receive and count persisted through official endpoints', 'negative quantity, incompatible unit, wrong role rejected; requested foreign branch cannot escape own-branch report scope'], remaining: ['two genuine dated counts and theoretical sales reconciliation', 'no stock screen exists in FE'] }, null, 2))
  } finally { await actors.close() }
})

test('OPERATIONS actual scoped list report inbox and unavailable AI screens survive responsive navigation', async ({ browser }, info) => {
  test.skip(process.env.E2E_USE_ISOLATED_HOST !== 'true', 'Dedicated operational test database only')
  test.setTimeout(180_000)
  const actors = new Actors(browser, String(info.project.use.baseURL), process.env.E2E_PRODUCT_OPERATIONS)
  try {
    const rd = await actors.login('RD_MANAGER')
    for (const route of ['pilots', 'launch', 'sales', 'quality-summary', 'notifications', 'finance-ai', 'sensory-lab']) {
      for (const width of [1440, 768, 390, 360]) {
        await rd.setViewportSize({ width, height: 1000 })
        await rd.goto('/rd-manager/' + route)
        await expect(rd.locator('.workspace-header')).toBeVisible()
        await expect(rd.getByText('Không tìm thấy trang', { exact: true })).toHaveCount(0)
        expect(await rd.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true)
      }
    }
    expect((await api(rd, 'Notifications.Inbox', {}, undefined, { page: 1, size: 20 })).ok).toBe(true)
    expect((await api(rd, 'BranchAudits.Summary')).ok).toBe(true)
    expect((await api(rd, 'Sales.List', {}, undefined, { page: 1, size: 20 })).ok).toBe(true)
  } finally { await actors.close() }
})
