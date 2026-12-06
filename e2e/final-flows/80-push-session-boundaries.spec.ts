import { test, expect } from '@playwright/test'
import fs from 'node:fs'
import process from 'node:process'
import { Actors } from './harness.js'

test('PUSH07 browser adapter logout detaches subscription, clears private notification and leaves login usable', async ({ browser }, info) => {
  test.skip(process.env.E2E_USE_ISOLATED_HOST !== 'true', 'Isolated auth runtime only; subscription API is an explicit test adapter')
  const actors = new Actors(browser, String(info.project.use.baseURL), 'e2e-private/provider-20261126-push-session-operations.json')
  try {
    const page = await actors.login('TRAINER')
    let deleted = 0
    await page.route('**/api/v1/me/push-subscriptions?*', route => {
      if (route.request().method() !== 'DELETE') return route.continue()
      deleted++; return route.fulfill({ status: 204 })
    })
    await page.evaluate(() => {
      const state = { unsubscribed: 0, closed: 0 }
      Object.defineProperty(window, '__pushProbe', { configurable: true, value: state })
      const fake = { active: { scriptURL: location.origin + '/push-worker.js' }, pushManager: { getSubscription: async () => ({ endpoint: 'https://push.example.invalid/TEST_ONLY', unsubscribe: async () => { state.unsubscribed++; return true } }) }, getNotifications: async () => [{ close: () => { state.closed++ } }] }
      Object.defineProperty(navigator.serviceWorker, 'getRegistration', { configurable: true, value: async () => fake })
    })
    await page.getByRole('button', { name: 'Đăng xuất', exact: true }).click()
    await expect.poll(() => deleted).toBe(1)
    expect(await page.evaluate(() => (window as unknown as { __pushProbe: object }).__pushProbe)).toEqual({ unsubscribed: 1, closed: 1 })
    await expect(page).toHaveURL(/\/login/)
    for (const width of [1440,768,390,360]) {
      await page.setViewportSize({ width, height: 1000 })
      await expect(page.locator('#username')).toBeVisible()
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true)
    }
    fs.writeFileSync('e2e-private/provider-20261126-push-session-browser.json', JSON.stringify({ result: 'PASS_ISOLATED', execution: 'actual browser auth/logout with explicitly mocked subscription and notification APIs/DELETE response', assertions: ['browser subscription removed', 'existing notification closed', 'local logout and login UI retained at four widths'], remaining: ['no real push subscription/provider send or OS receipt', 'resource-specific push click route remains unimplemented'] }, null, 2))
  } finally { await actors.close() }
})
