import { test, expect } from '@playwright/test'
import fs from 'node:fs'
import process from 'node:process'
import { Actors, api } from './harness.js'

test('RESUME natural calendar END and ROLLOUT only for the owned fully observed pilot', async ({ browser }, info) => {
  test.skip(process.env.E2E_OPERATIONS_PREFIX !== 'retest-20261125', 'Current isolated retained pilot only')
  test.setTimeout(90_000)
  const prefix = process.env.E2E_OPERATIONS_PREFIX!
  const s = JSON.parse(fs.readFileSync(process.env.E2E_PRODUCT_LEDGER!, 'utf8'))
  const owned = JSON.parse(fs.readFileSync('e2e-private/' + prefix + '-pilot-pos-20261125.json', 'utf8'))
  const today = new Date(Date.now() + 7 * 3600_000).toISOString().slice(0,10)
  test.skip(today <= owned.endDate, 'BLOCKED_TIME: natural END starts the day after the frozen endDate; no clock or scheduler bypass')
  const actors = new Actors(browser, String(info.project.use.baseURL), process.env.E2E_PRODUCT_OPERATIONS)
  try {
    const rd = await actors.login('RD_MANAGER'), trainer = await actors.login('TRAINER')
    const id = Number(owned.pilotId)
    const pilot = await api(rd, 'Pilots.Get', { id }); expect(pilot.ok).toBe(true)
    expect(pilot.data.recipeVersionId).toBe(s.ids.version); expect(pilot.data.state).toBe('ENDED')
    expect((await api(trainer, 'Courses.Get', { id: s.ids.course })).data.state).toBe('PUBLISHED')
    expect((await api(trainer, 'Certificates.Get', { id: s.ids.certificate })).data.status).toBe('VALID')
    const evaluation = await api(rd, 'Pilots.Evaluation', { id }); expect(evaluation.ok).toBe(true)
    expect(evaluation.data.coverageComplete).toBe(true); expect(evaluation.data.overall).toBe('PASS')
    // Retain any previously recorded decision. This pilot is never reused for REVISE/DISCONTINUE.
    if (pilot.data.decision) expect((pilot.data.decision as { decision: string }).decision).toBe('ROLLOUT')
    else {
      await rd.goto('/rd-manager/pilots/' + id)
      await rd.getByRole('button', { name: 'Ghi quyết định', exact: true }).click()
      await rd.locator('#decision').selectOption('ROLLOUT')
      await rd.locator('#note').fill('Synthetic isolated rollout after the actual frozen period ended; recorded sales and certification gates verified')
      const pending = rd.waitForResponse(r => r.request().method() === 'POST' && new URL(r.url()).pathname.endsWith('/pilots/' + id + '/decision'))
      rd.once('dialog', dialog => dialog.accept())
      await rd.getByRole('dialog').locator('button[type=submit]').click(); expect((await pending).status()).toBe(200)
      await rd.getByRole('dialog').locator('footer').getByRole('button', { name: 'Đóng', exact: true }).click(); await rd.reload()
    }
    const readback = await api(rd, 'Pilots.Get', { id }); expect((readback.data.decision as { decision: string }).decision).toBe('ROLLOUT')
    expect((await api(rd, 'Pilots.Decide', { id }, { decision: 'ROLLOUT', note: 'Duplicate must not replace history' })).status).toBe(409)
    fs.writeFileSync('e2e-private/' + prefix + '-natural-rollout-20261125.json', JSON.stringify({ result: 'PASS_ISOLATED', execution: 'actual wall-clock maturity and UI/HTTP/DB; no direct scheduler invocation', observedAt: new Date().toISOString(), pilotId: id, frozenEndDate: owned.endDate, decision: 'ROLLOUT', assertions: ['official GET observed natural ENDED', 'current actual certification and recorded-period sales evaluation PASS', 'UI decision retained after F5', 'duplicate decision409'], remaining: ['REVISE and DISCONTINUE require separate owned pilot graphs', 'no claim about automatic production scheduler intervals'] }, null, 2))
  } finally { await actors.close() }
})
