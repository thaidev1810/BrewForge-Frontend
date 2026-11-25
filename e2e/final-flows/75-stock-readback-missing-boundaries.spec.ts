import { test, expect } from '@playwright/test'
import fs from 'node:fs'
import process from 'node:process'
import { Actors, api } from './harness.js'

test('RETEST missing stock opening or distinct closing count cannot fabricate a loss line', async ({ browser }, info) => {
  test.skip(process.env.E2E_USE_ISOLATED_HOST !== 'true', 'Read-only follow-up of the owned dated stock fixture')
  const prefix = process.env.E2E_OPERATIONS_PREFIX || 'operations'
  const s = JSON.parse(fs.readFileSync('e2e-private/' + prefix + '-stock-boundaries-20261125.json', 'utf8'))
  const actors = new Actors(browser, String(info.project.use.baseURL), process.env.E2E_PRODUCT_OPERATIONS)
  try {
    const manager = await actors.login('BRANCH_MANAGER')
    const beforeOpening = new Date(Date.parse(s.openingDate + 'T00:00:00+07:00') - 86400_000 + 7 * 3600_000).toISOString().slice(0,10)
    const missingOpening = await api(manager, 'Stock.LossReport', {}, undefined, { from: beforeOpening, to: s.closingDate })
    const missingClosing = await api(manager, 'Stock.LossReport', {}, undefined, { from: s.openingDate, to: s.openingDate })
    for (const result of [missingOpening, missingClosing]) {
      expect(result.ok).toBe(true)
      expect((result.data.lines as { ingredientId: number }[]).some(line => line.ingredientId === s.ingredientId)).toBe(false)
    }
    const valid = await api(manager, 'Stock.LossReport', {}, undefined, { from: s.openingDate, to: s.closingDate }); expect(valid.ok).toBe(true)
    const line = (valid.data.lines as Record<string, unknown>[]).find(row => row.ingredientId === s.ingredientId)!
    expect(line.actualUsed).toBe(3.3); expect(line.theoreticalUsed).toBe(3); expect(line.variancePct).toBe(10)
    fs.writeFileSync('e2e-private/' + prefix + '-stock-missing-boundaries-20261125.json', JSON.stringify({ result: 'PASS_ISOLATED', execution: 'actual HTTP/DB read-only; no duplicate fixture writes', ingredientId: s.ingredientId, beforeOpening, actualPeriod: [s.openingDate, s.closingDate], assertions: ['no loss line without opening count', 'no loss line without a distinct closing count', 'valid two-boundary report still matches after POS corrections/replay restored3cups'] }, null, 2))
  } finally { await actors.close() }
})
