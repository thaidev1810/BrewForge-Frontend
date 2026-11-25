import { test, expect } from '@playwright/test'
import fs from 'node:fs'
import process from 'node:process'
import { Actors, api } from './harness.js'

test('RETEST pilot calendar readiness probe records actual end gate without pretending an END lifecycle', async ({ browser }, info) => {
  test.skip(process.env.E2E_USE_ISOLATED_HOST !== 'true', 'Owned isolated pilot only')
  const prefix = process.env.E2E_OPERATIONS_PREFIX || 'operations'
  const prior = JSON.parse(fs.readFileSync('e2e-private/' + prefix + '-pilot-pos-20261125.json', 'utf8'))
  const actors = new Actors(browser, String(info.project.use.baseURL), process.env.E2E_PRODUCT_OPERATIONS)
  try {
    const rd = await actors.login('RD_MANAGER')
    // Official GET invokes EndDue by implementation. Never call a scheduler method or alter time.
    const pilot = await api(rd, 'Pilots.Get', { id: prior.pilotId }); expect(pilot.ok).toBe(true)
    const now = new Date(), today = new Date(now.getTime() + 7 * 3600_000).toISOString().slice(0,10)
    const endDate = String(pilot.data.endDate), ended = today > endDate
    expect(pilot.data.state).toBe(ended ? 'ENDED' : 'RUNNING')
    const evaluation = await api(rd, 'Pilots.Evaluation', { id: prior.pilotId }); expect(evaluation.ok).toBe(true)
    const readiness = await api(rd, 'Pilots.Readiness', { id: prior.pilotId }); expect(readiness.ok).toBe(true)
    const resumeAt = new Date(Date.parse(endDate + 'T00:00:00+07:00') + 86400_000).toISOString()
    fs.writeFileSync('e2e-private/' + prefix + '-pilot-calendar-20261125.json', JSON.stringify({ result: ended ? 'NOT_RUN' : 'BLOCKED_TIME', completedProbe: 'PASS_ISOLATED', execution: 'actual current-time official GET; no scheduler invocation or clock/deadline changes', observedAt: now.toISOString(), tradingDate: today, endDate, state: pilot.data.state, pilotId: prior.pilotId, resumeAtUtc: resumeAt, resumeAtVietnam: new Date(Date.parse(resumeAt) + 7 * 3600_000).toISOString().slice(0,19) + '+07:00', evaluation: evaluation.data, readiness: readiness.data, remaining: ended ? ['Natural ENDED observed; decision remains explicit unexecuted operation'] : ['Natural END and irreversible decision not yet executable', 'Keep owned pilot graph/certification valid; use a separate graph for impact regression'] }, null, 2))
  } finally { await actors.close() }
})
