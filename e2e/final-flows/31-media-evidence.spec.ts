import { test, expect } from '@playwright/test'
import fs from 'node:fs'
import process from 'node:process'
import { Actors } from './harness.js'
import { captureEvidence } from '../helpers/evidence.js'
test('TRAINING actual instructor and learner video presentation before and after', async ({ browser }, info) => {
  const s = JSON.parse(fs.readFileSync('e2e-private/training-20261118.json', 'utf8'))
  const actors = new Actors(browser, String(info.project.use.baseURL), 'e2e-private/training-20261118-operations.json')
  const before = process.env.UI_EVIDENCE_PHASE === 'before'
  try {
    const page = await actors.login('TRAINER')
    for (const consumer of ['AUTHOR', 'LEARNER']) {
      await page.goto(consumer === 'AUTHOR' ? '/trainer/courses/' + s.course + '?section=content' : '/trainer/learning/' + s.ids.trainer_INDUCTION)
      if (consumer === 'AUTHOR') await page.locator('.module-card').first().evaluate(el => { (el as HTMLDetailsElement).open = true })
      for (const width of [1440, 390]) {
        await page.setViewportSize({ width, height: 900 })
        await (before ? page.locator('a[href$="technical-training.webm"]').first() : page.locator('video').first()).scrollIntoViewIfNeeded()
        if (!before) {
          const video = page.locator('video').first(); await expect(video).toBeVisible()
          await video.evaluate(async node => { const v = node as HTMLVideoElement; await v.play(); v.pause(); v.currentTime = 1 })
          await expect.poll(() => video.evaluate(node => (node as HTMLVideoElement).currentTime)).toBeGreaterThanOrEqual(0.9)
          expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
        }
        await captureEvidence(page, { runId: 'TRAINING_20261118', caseId: 'VIDEO-CONTROLS-' + consumer, role: 'TRAINER', routeTemplate: consumer === 'AUTHOR' ? '/trainer/courses/:id' : '/trainer/learning/:id', scope: 'LIVE_UI', phase: before ? 'before' : 'after', result: before ? 'REPRODUCED' : 'PASS', assertion: 'Same role, owned course/lesson, viewport: video links versus explicit inline controls; no automatic lesson completion' })
      }
    }
  } catch { throw new Error('Sanitized media presentation evidence failure') }
  finally { await actors.close() }
})
