import { test, expect } from '@playwright/test'
import fs from 'node:fs'
import process from 'node:process'
import { Actors, api } from './harness.js'

test('REV DIS separate owned pilots freeze periods and resume explicit decisions after natural maturity', async ({ browser }, info) => {
  test.skip(process.env.E2E_OPERATIONS_PREFIX !== 'retest-20261125', 'Owned retained graph only')
  test.setTimeout(100_000)
  const s = JSON.parse(fs.readFileSync(process.env.E2E_PRODUCT_LEDGER!, 'utf8'))
  const impact = JSON.parse(fs.readFileSync('e2e-private/retest-20261125-impact-cross-trigger-20261125.json', 'utf8'))
  const file = 'e2e-private/provider-20261126-pilot-decisions.json'
  const state = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : { pilots: [] }
  const actors = new Actors(browser, String(info.project.use.baseURL), process.env.E2E_PRODUCT_OPERATIONS)
  try {
    const rd = await actors.login('RD_MANAGER'), trainer = await actors.login('TRAINER')
    const today = new Date(Date.now() + 7 * 3600_000).toISOString().slice(0, 10)
    // These are two distinct fixture-owned released versions. Never reuse the already-decided pilot1.
    for (const [decision, version] of [['REVISE', s.ids.version], ['DISCONTINUE', impact.graph.versionId]] as const) {
      expect(Number(version)).toBeGreaterThan(0)
      let row = state.pilots.find((p: { decision: string }) => p.decision === decision)
      if (!row) {
        const created = await api(rd, 'Pilots.Create', {}, { recipeVersionId: version, name: 'PROVIDER_20261126 synthetic ' + decision, startDate: today, endDate: today, minCertifiedStaff: 1, branchIds: [s.ids.branch], criteria: [{ type: 'ABSOLUTE', cupsPerDayPerBranch: 1 }] })
        expect(created.ok).toBe(true)
        row = { id: created.data.id, decision, versionId: version, endDate: today }
        state.pilots.push(row); fs.writeFileSync(file, JSON.stringify(state))
      }
      let pilot = await api(rd, 'Pilots.Get', { id: row.id })
      if (pilot.data.state === 'DRAFT') {
        await rd.goto('/rd-manager/pilots/' + row.id)
        await rd.getByRole('button', { name: 'Bắt đầu thử nghiệm', exact: true }).click()
        const pending = rd.waitForResponse(r => r.request().method() === 'POST' && new URL(r.url()).pathname.endsWith('/pilots/' + row.id + '/start'))
        await rd.getByRole('dialog').locator('button[type=submit]').click(); expect((await pending).status()).toBe(200)
        await rd.getByRole('dialog').locator('footer').getByRole('button', { name: 'Đóng', exact: true }).click()
      }
      pilot = await api(rd, 'Pilots.Get', { id: row.id })
      expect((await api(trainer, 'Pilots.Decide', { id: row.id }, { decision, note: 'wrong role' })).status).toBe(403)
      if (today <= row.endDate) {
        expect(pilot.data.state).toBe('RUNNING')
        expect((await api(rd, 'Pilots.Decide', { id: row.id }, { decision, note: 'early refusal' })).status).toBe(409)
        row.result = 'BLOCKED_TIME'; row.resumeAtVietnam = '2026-11-27T00:00:00+07:00'
        row.completed = ['official creation', 'UI start', 'frozen period', 'wrong-role403', 'early-decision409']
      } else {
        expect(pilot.data.state).toBe('ENDED')
        if (!pilot.data.decision) {
          await rd.goto('/rd-manager/pilots/' + row.id)
          await rd.getByRole('button', { name: 'Ghi quyết định', exact: true }).click()
          await rd.locator('#decision').selectOption(decision)
          await rd.locator('#note').fill('Synthetic ' + decision + ' after actual calendar maturity')
          const pending = rd.waitForResponse(r => r.request().method() === 'POST' && new URL(r.url()).pathname.endsWith('/pilots/' + row.id + '/decision'))
          rd.once('dialog', d => d.accept())
          await rd.getByRole('dialog').locator('button[type=submit]').click(); expect((await pending).status()).toBe(200)
          await rd.getByRole('dialog').locator('footer').getByRole('button', { name: 'Đóng', exact: true }).click(); await rd.reload()
        }
        expect(((await api(rd, 'Pilots.Get', { id: row.id })).data.decision as { decision: string }).decision).toBe(decision)
        expect((await api(rd, 'Pilots.Decide', { id: row.id }, { decision, note: 'duplicate' })).status).toBe(409)
        row.result = 'PASS_ISOLATED'; row.remaining = ['verify branch/version history and notification effects against predecision snapshot']
      }
      row.snapshot = (await api(rd, 'Pilots.Evaluation', { id: row.id })).data
      fs.writeFileSync(file, JSON.stringify(state, null, 2))
    }
  } finally { await actors.close() }
})
