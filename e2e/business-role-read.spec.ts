import { test, expect } from '@playwright/test'
import { login } from './inventory54.helpers.js'

for (const item of [
  { id: 'BA-SOP-READ', user: 'rdspec', route: '/rd-specialist/recipes', endpoint: '/recipes' },
  { id: 'BA-WORKSHOP-READ', user: 'trainer', route: '/trainer/workshops', endpoint: '/workshops' },
  { id: 'BA-PILOT-READ', user: 'rdmanager', route: '/rd-manager/pilots', endpoint: '/pilots' },
]) {
  test(`${item.id} reads its role-scoped page and survives reload`, async ({ browser }) => {
    const context = await browser.newContext(), page = await context.newPage()
    await login(page, item.user)
    const load = page.waitForResponse(r => new URL(r.url()).pathname === `/api/v1${item.endpoint}` && r.request().method() === 'GET')
    await page.goto(item.route)
    expect((await load).status()).toBe(200)
    await expect(page.locator('main h1').first()).toBeVisible()
    const reload = page.waitForResponse(r => new URL(r.url()).pathname === `/api/v1${item.endpoint}` && r.request().method() === 'GET')
    await page.reload()
    expect((await reload).status()).toBe(200)
    await page.locator('main h1').first().screenshot({ path: test.info().outputPath('page-title.png') })
    await context.close()
  })
}
