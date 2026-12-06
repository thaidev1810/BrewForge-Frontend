import { test, expect } from '@playwright/test'
import fs from 'node:fs'
import { Actors, api } from './harness.js'

test('MERGE read-only live learner responsive regression and pilot current state', async ({ browser }, info) => {
  test.setTimeout(90_000)
  const actors = new Actors(browser, String(info.project.use.baseURL), 'e2e-private/merge-readback-operations.json')
  const s = JSON.parse(fs.readFileSync('e2e-private/merge-product-20261125.json', 'utf8'))
  try {
    const learner = await actors.loginGenerated(s.users[0].username, s.users[0].password, '/trainer/dashboard')
    await learner.goto('/trainer/learning/' + s.ids.enrollment0)
    for (const width of [1440,768,390,360]) {
      await learner.setViewportSize({ width, height: 1000 })
      await learner.goto('/trainer/learning/' + s.ids.enrollment0)
      await expect(learner.locator('main h1')).toContainText(s.runId)
      await learner.evaluate(() => document.fonts.ready)
      const overflow = await learner.evaluate(() => [...document.querySelectorAll('body *')].filter(el => el.getBoundingClientRect().right > innerWidth + 1).slice(0, 8).map(el => ({ tag: el.tagName, cls: el.className, parent: el.parentElement?.className, width: el.getBoundingClientRect().width })))
      if (overflow.length) console.log(JSON.stringify({ width, overflow, tabs: await learner.locator('.tabs').evaluate(el => ({ width: el.getBoundingClientRect().width, overflow: getComputedStyle(el).overflow, display: getComputedStyle(el).display })) }))
      expect(await learner.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width + 1)
    }
    const rd = await actors.login('RD_MANAGER')
    const pilot = await api(rd, 'Pilots.Get', { id: 2 })
    const evaluation = await api(rd, 'Pilots.Evaluation', { id: 2 })
    const readiness = await api(rd, 'Pilots.Readiness', { id: 2 })
    const report = { status: 'PASS_LIVE_API', pilotId: 2, pilotState: pilot.data.state, decision: pilot.data.decision, endDate: pilot.data.endDate, evaluationStatus: evaluation.status, overall: evaluation.data.overall, coverageComplete: evaluation.data.coverageComplete, readinessStatus: readiness.status }
    fs.writeFileSync('e2e-private/merge-readback-20261125.json', JSON.stringify(report, null, 2))
    console.log(JSON.stringify(report))
    expect(pilot.ok && evaluation.ok && readiness.ok).toBe(true)
  } finally { await actors.close() }
})
