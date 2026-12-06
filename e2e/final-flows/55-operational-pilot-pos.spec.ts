import { test, expect, type Page } from '@playwright/test'
import fs from 'node:fs'
import process from 'node:process'
import { Actors, api } from './harness.js'

async function confirm(page: Page, suffix: string) {
  const pending = page.waitForResponse(r => r.request().method() === 'POST' && new URL(r.url()).pathname.endsWith(suffix))
  await page.getByRole('dialog').locator('button[type=submit]').click()
  const response = await pending; expect(response.status()).toBe(200)
  await page.getByRole('dialog').locator('footer').getByRole('button', { name: 'Đóng', exact: true }).click()
}
test('OPERATIONS pilot starts and opens with real coverage; POS partial import persists; early decision stays blocked', async ({ browser }, info) => {
  test.skip(process.env.E2E_USE_ISOLATED_HOST !== 'true', 'Dedicated operational test database only')
  test.setTimeout(180_000)
  const s = JSON.parse(fs.readFileSync(process.env.E2E_PRODUCT_LEDGER!, 'utf8'))
  const file = 'e2e-private/' + (process.env.E2E_OPERATIONS_PREFIX || 'operations') + '-pilot-pos-20261125.json'
  const state = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : { pilotId: 0 }
  const actors = new Actors(browser, String(info.project.use.baseURL), process.env.E2E_PRODUCT_OPERATIONS)
  let stage = 'actual coverage and owned draft'
  try {
    const rd = await actors.login('RD_MANAGER'), manager = await actors.login('BRANCH_MANAGER')
    const today = new Date(Date.now() + 7 * 3600_000).toISOString().slice(0, 10)
    if (!state.pilotId) {
      const created = await api(rd, 'Pilots.Create', {}, { recipeVersionId: s.ids.version, name: s.runId + ' synthetic pilot', startDate: today, endDate: today, minCertifiedStaff: 1, branchIds: [s.ids.branch], criteria: [{ type: 'ABSOLUTE', cupsPerDayPerBranch: 1 }] })
      expect(created.ok).toBe(true); state.pilotId = created.data.id; state.endDate = today; fs.writeFileSync(file, JSON.stringify(state, null, 2))
    }
    let pilot = await api(rd, 'Pilots.Get', { id: state.pilotId }); expect(pilot.data.recipeVersionId).toBe(s.ids.version)
    if (pilot.data.state === 'DRAFT') {
      stage = 'start UI'
      await rd.goto('/rd-manager/pilots/' + state.pilotId)
      await rd.getByRole('button', { name: 'Bắt đầu thử nghiệm', exact: true }).click()
      await confirm(rd, '/pilots/' + state.pilotId + '/start')
    }
    stage = 'coverage read and go-live UI'
    expect((await api(rd, 'Pilots.Readiness', { id: state.pilotId })).ok).toBe(true)
    pilot = await api(rd, 'Pilots.Get', { id: state.pilotId })
    const branches = pilot.data.branches as { branchId: number; readinessState: string }[]
    if (branches.find(b => b.branchId === s.ids.branch)?.readinessState !== 'LIVE') {
      await rd.goto('/rd-manager/pilots/' + state.pilotId)
      // Pilot readiness/launch is a detail tab; the action is never inferred from list state.
      const tab = rd.getByRole('tab', { name: /Sẵn sàng|Thử nghiệm|Triển khai/ })
      if (await tab.count()) await tab.first().click()
      await rd.locator('#live-branch').selectOption(String(s.ids.branch))
      await rd.getByRole('button', { name: 'Mở bán', exact: true }).click()
      await confirm(rd, '/pilots/' + state.pilotId + '/branches/' + s.ids.branch + '/go-live')
    }
    await rd.reload()
    const live = await api(rd, 'Pilots.Get', { id: state.pilotId })
    expect((live.data.branches as { branchId: number; readinessState: string }[]).find(b => b.branchId === s.ids.branch)?.readinessState).toBe('LIVE')
    stage = 'POS actual CSV partial import UI'
    const recipe = await api(rd, 'Recipes.Get', { id: s.ids.recipe }), branch = await api(rd, 'Branches.Get', { id: s.ids.branch })
    const csv = 'branch_code,drink_code,trading_date,quantity\r\n' + branch.data.branchCode + ',' + recipe.data.recipeCode + ',' + today + ',3\r\n' + branch.data.branchCode + ',UNKNOWN_' + s.ids.recipe + ',' + today + ',2\r\n'
    await manager.goto('/store-manager/sales')
    await manager.getByRole('button', { name: 'Nhập CSV / XLSX', exact: true }).click()
    await manager.locator('#upload-file').setInputFiles({ name: 'synthetic-operational-pos.csv', mimeType: 'text/csv', buffer: Buffer.from(csv) })
    const imported = manager.waitForResponse(r => r.request().method() === 'POST' && new URL(r.url()).pathname.endsWith('/sales/import'))
    await manager.getByRole('dialog').locator('button[type=submit]').click()
    const response = await imported; expect(response.ok()).toBe(true); const receipt = await response.json()
    expect(receipt.accepted).toBe(1); expect(receipt.rejected).toBe(1)
    await manager.goto('/store-manager/sales'); await manager.reload()
    const sales = await api(manager, 'Sales.List', {}, undefined, { recipeId: s.ids.recipe, branchId: s.ids.branch, from: today, to: today })
    expect(sales.ok).toBe(true); expect((sales.data.items as { cupsSold: number; recipeVersionId: number }[]).some(row => row.cupsSold === 3 && row.recipeVersionId === s.ids.version)).toBe(true)
    stage = 'no premature irreversible decision'
    expect((await api(rd, 'Pilots.Decide', { id: state.pilotId }, { decision: 'ROLLOUT', note: 'Synthetic early decision must be rejected' })).status).toBe(409)
    Object.assign(state, { result: 'PASS_ISOLATED', execution: 'actual browser UI and HTTP with isolated PostgreSQL', importJobId: receipt.jobId, accepted: receipt.accepted, rejected: receipt.rejected, assertions: ['start/go-live UI with actual certificates', 'real CSV partial import and F5 sales readback', 'early rollout rejected'], remaining: ['BLOCKED_TIME: END and irreversible decision after actual pilot period; no clock changes'] })
    fs.writeFileSync(file, JSON.stringify(state, null, 2))
  } catch { throw new Error('Sanitized operational pilot/POS failure at ' + stage) }
  finally { await actors.close() }
})
