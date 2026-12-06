import { test, expect } from '@playwright/test'

const base = process.env.E2E_API_BASE_URL ?? 'http://localhost:5115/api/v1'
const password = 'Test-Only-Passw0rd'
const cases = [
  { username: 'admin', route: '/admin/dashboard', width: 1440, timezoneId: 'Asia/Ho_Chi_Minh' },
  { username: 'branchmgr', route: '/store-manager/branch-inventory', width: 768, timezoneId: 'UTC' },
  { username: 'trainer', route: '/trainer/workshops', width: 390, timezoneId: 'America/Los_Angeles' },
  { username: 'trainee', route: '/barista/learning-path', width: 360, timezoneId: 'Asia/Ho_Chi_Minh' },
] as const

test('owned Testing runtime smoke: role navigation, CRUD readback, F5/relogin, TZ and responsive widths', async ({ browser }) => {
  test.setTimeout(180_000)
  const observations: Array<Record<string, unknown>> = []
  for (const scenario of cases) {
    const context = await browser.newContext({ viewport: { width: scenario.width, height: 900 }, timezoneId: scenario.timezoneId })
    const page = await context.newPage()
    const login = async () => {
      await page.goto('/login')
      await page.locator('#username').fill(scenario.username)
      await page.locator('#password').fill(password)
      const pending = page.waitForResponse(response => response.url() === `${base}/auth/login` && response.request().method() === 'POST')
      await page.locator('form button[type="submit"]').click()
      expect((await pending).status()).toBe(200)
      await page.waitForURL(url => url.pathname !== '/login' && url.pathname !== '/')
    }
    await login()
    await page.goto(scenario.route)
    await expect(page.locator('main h1').first()).toBeVisible()
    const alerts = await page.getByRole('alert').allTextContents()
    const workspaceDate = await page.locator('.workspace-header .muted').textContent()
    const geometry = await page.evaluate(() => ({ viewport: document.documentElement.clientWidth, document: document.documentElement.scrollWidth }))
    expect(geometry.document).toBeLessThanOrEqual(geometry.viewport)
    await page.reload()
    await expect(page.locator('main h1').first()).toBeVisible()

    if (scenario.username === 'branchmgr') {
      const inventory = page.waitForResponse(response => response.url().startsWith(`${base}/branch-inventory`) && response.request().method() === 'GET')
      await page.reload()
      expect((await inventory).status()).toBe(200)
      const originalName = (await page.locator('.user-chip strong').textContent())!.trim()
      await page.goto('/store-manager/account')
      const name = page.locator('#own-full-name')
      await expect(name).toHaveValue(originalName)
      const changedName = `${originalName} WF-smoke`
      await name.fill(changedName)
      await page.locator('#own-current-password').fill(password)
      const update = page.waitForResponse(response => response.url() === `${base}/auth/me` && response.request().method() === 'PUT')
      await page.locator('form button[type="submit"]').click()
      expect((await update).status()).toBeLessThan(300)
      await page.reload()
      await expect(name).toHaveValue(changedName)
      await name.fill(originalName)
      await page.locator('#own-current-password').fill(password)
      const restore = page.waitForResponse(response => response.url() === `${base}/auth/me` && response.request().method() === 'PUT')
      await page.locator('form button[type="submit"]').click()
      expect((await restore).status()).toBeLessThan(300)
      await page.reload()
      await expect(name).toHaveValue(originalName)
    }

    observations.push({ roleUser: scenario.username, route: scenario.route, width: scenario.width, timezoneId: scenario.timezoneId, workspaceDate, documentWidth: geometry.document, viewportWidth: geometry.viewport, alerts })
    await page.locator('header button').last().click()
    await page.waitForURL(/\/login$/)
    await login()
    await page.reload()
    await expect(page.locator('main h1').first()).toBeVisible()
    await context.close()
  }
  expect(new Set(observations.map(row => row.workspaceDate)).size).toBe(1)
  console.log(`WATERFALL_SMOKE ${JSON.stringify(observations)}`)
})
