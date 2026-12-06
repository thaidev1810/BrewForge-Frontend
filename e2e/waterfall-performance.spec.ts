import { test, expect } from '@playwright/test'
import fs from 'node:fs'

const api = process.env.E2E_API_BASE_URL ?? 'http://localhost:5114/api/v1'
const password = 'Test-Only-Passw0rd'
const views = [
  { role: 'admin', route: '/admin/dashboard', name: 'dashboard' },
  { role: 'branchmgr', route: '/store-manager/branch-inventory', name: 'inventory' },
  { role: 'branchmgr', route: '/store-manager/workshops', name: 'workshop-calendar' },
  { role: 'trainingmgr', route: '/training-manager/assignments', name: 'large-assignment-table' },
  { role: 'trainer', route: '/trainer/courses/2', name: 'course-player-detail' },
  { role: 'trainee', route: '/barista/learning-path', name: 'learner-path' },
] as const

test('isolated performance lab: cold/warm representative pages and assignment pagination', async ({ browser }) => {
  test.setTimeout(180_000)
  const observations: Array<Record<string, unknown>> = []
  for (const view of views) {
    const context = await browser.newContext({ viewport: { width: 1440, height: 900 } })
    const page = await context.newPage()
    await page.goto('/login')
    await page.locator('#username').fill(view.role)
    await page.locator('#password').fill(password)
    const login = page.waitForResponse(response => response.url() === `${api}/auth/login` && response.request().method() === 'POST')
    await page.locator('form button[type="submit"]').click()
    expect((await login).status()).toBe(200)
    await page.waitForURL(url => url.pathname !== '/login' && url.pathname !== '/')
    const cdp = await context.newCDPSession(page)
    await cdp.send('Network.enable')
    await cdp.send('Network.clearBrowserCache')
    await cdp.detach()

    const samples: Array<Record<string, unknown>> = []
    for (let index = 0; index < 4; index++) {
      const started = performance.now()
      const response = await page.goto(view.route)
      expect(response?.status()).toBe(200)
      await expect(page.locator('main h1').first()).toBeVisible()
      await page.waitForLoadState('networkidle', { timeout: 8000 }).catch(() => undefined)
      const entry = await page.evaluate(() => {
        const navigation = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming | undefined
        const resources = performance.getEntriesByType('resource').filter(item => item.name.includes('/api/v1/'))
        return {
          domContentLoadedMs: navigation?.domContentLoadedEventEnd ?? 0,
          loadMs: navigation?.loadEventEnd ?? 0,
          apiRequestCount: resources.length,
          apiResourceMs: resources.map(item => item.duration),
          largestApiTransferBytes: Math.max(0, ...resources.map(item => (item as PerformanceResourceTiming).transferSize)),
        }
      })
      samples.push({ kind: index === 0 ? 'cold-route' : 'warm-route', routeElapsedMs: +(performance.now() - started).toFixed(2), ...entry })
      if (index === 0 && view.name === 'large-assignment-table') {
        expect(await page.locator('table tbody tr').count()).toBe(20)
        const interactionStart = performance.now()
        const pageTwo = page.waitForResponse(response => {
          if (!response.url().startsWith(`${api}/assignments`) || response.request().method() !== 'GET') return false
          return new URL(response.url()).searchParams.get('page') === '2'
        })
        await page.locator('.pagination button').last().click()
        const nextResponse = await pageTwo
        expect(nextResponse.status()).toBe(200)
        expect(await page.locator('table tbody tr').count()).toBe(20)
        samples.push({ kind: 'pagination-interaction', latencyMs: +(performance.now() - interactionStart).toFixed(2), status: nextResponse.status(), visibleRows: 20 })
      }
    }
    observations.push({ page: view.name, role: view.role, samples })
    await context.close()
  }

  const output = process.env.WF_PERF_OUTPUT
  if (output) fs.writeFileSync(output, JSON.stringify({ runId: 'WATERFALL_PERF_20261130_2220', measurement: 'Browser lab, Chromium, local loopback; clear browser cache after authentication for first route, then three warm-route visits per page; no real-user percentiles or Web Vitals claimed.', pages: observations }, null, 2))
  console.log(`WATERFALL_BROWSER_PERF ${JSON.stringify(observations)}`)
})
