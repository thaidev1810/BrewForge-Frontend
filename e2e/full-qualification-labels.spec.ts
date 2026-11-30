import { test, expect } from '@playwright/test'
import fs from 'node:fs'
import { Actors, call, dir } from './inventory54.helpers.js'
import type { QualificationRoundView } from '../src/services/backend/contracts.js'

test('qualification review shows semantic SOP version, step content and appointed person names at four widths', async ({ browser, request }) => {
  test.skip(process.env.E2E_FULL_UI !== 'true', 'Owned qualification only')
  const flow = JSON.parse(fs.readFileSync(dir + '/qualification-flow.json', 'utf8'))
  const view = await call(request, 'trainingmgr', '/trainer-qualifications/' + flow.roundId) as QualificationRoundView
  expect(view.performanceItems.map(s => s.item).sort()).toEqual((JSON.parse(view.round.performanceChecklistJson) as string[]).sort())
  const actors = new Actors(browser)
  try {
    const p = await actors.page('rdmanager')
    await p.goto('/rd-manager/trainer-qualifications?round=' + flow.roundId)
    await expect(p.locator('main')).toContainText(view.sop.recipeName + ' · v' + view.sop.versionNo)
    await expect(p.locator('main').getByText(view.performanceItems[0].actionText, { exact: false }).first()).toBeVisible()
    const expert = view.people.find(person => person.id === view.experts[0].expertId)!
    await expect(p.locator('article').filter({ hasText: view.experts[0].rationale }).first()).toContainText(expert.name)
    for (const width of [1440, 768, 390, 360]) { await p.setViewportSize({ width, height: 1000 }); expect(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true) }
    const candidate = await actors.page(flow.candidates[0].username)
    const mine = await call(request, flow.candidates[0].username, '/trainer-qualifications/' + flow.roundId) as QualificationRoundView
    expect(mine.candidates).toHaveLength(1); expect(mine.candidates[0].candidate.userId).toBe(flow.candidates[0].userId)
    await candidate.goto('/trainer/trainer-qualifications?round=' + flow.roundId)
    await expect(candidate.getByTestId('qualification-candidate-' + flow.candidates[1].candidateId)).toHaveCount(0)
    fs.writeFileSync(dir + '/qualification-labels-scope.json', JSON.stringify({ status: 'PASS_LIVE_UI', semanticVersion: view.sop, performanceItems: view.performanceItems, expertNameShown: true, fourWidths: true, candidateOnlyOwnRow: true }, null, 2))
  } finally { await actors.close() }
})
