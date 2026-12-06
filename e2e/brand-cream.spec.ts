import { test, expect, type Page } from '@playwright/test'
import fs from 'node:fs'
import process from 'node:process'
import { Actors } from './inventory54.helpers.js'

const widths = [1440, 768, 390, 360]
async function fits(page: Page) {
  const size = await page.evaluate(() => ({ route: location.pathname, viewport: innerWidth, document: document.documentElement.scrollWidth }))
  expect(size.document, JSON.stringify(size)).toBeLessThanOrEqual(size.viewport + 2)
  if (size.route === '/store-manager/branch-inventory' && size.viewport === 768) {
    const positions = await page.evaluate(() => ({ headerBottom: document.querySelector('.workspace-header')!.getBoundingClientRect().bottom, mainTop: document.querySelector('#main-content')!.getBoundingClientRect().top }))
    expect(positions.mainTop).toBeGreaterThanOrEqual(positions.headerBottom)
  }
}

test('public palette, login keyboard validation and four viewport widths', async ({ page }) => {
  test.setTimeout(120_000)
  const errors: string[] = []
  page.on('pageerror', e => errors.push(e.message))
  for (const route of ['/', '/login']) {
    await page.goto(route)
    await expect(page.locator('h1').first()).toBeVisible()
    for (const width of widths) {
      await page.setViewportSize({ width, height: 1000 })
      await fits(page)
    }
  }
  const cta = page.getByRole('button', { name: 'Đăng nhập', exact: true })
  await expect(cta).toHaveCSS('background-color', 'rgb(142, 197, 255)')
  await expect(cta).toHaveCSS('color', 'rgb(59, 36, 24)')
  await cta.click()
  await expect(page.locator('#username')).toBeFocused()
  await expect(page.locator('#username-error')).toBeVisible()
  await page.locator('#password').fill('draft-kept')
  await page.getByRole('button', { name: 'Hiện mật khẩu' }).click()
  await expect(page.locator('#password')).toHaveValue('draft-kept')
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await expect(page.locator('.rise').first()).toHaveCSS('animation-duration', '1e-05s')
  expect(errors).toEqual([])
})

test('all eight role menus remain readable and fit at four widths', async ({ browser }) => {
  test.skip(process.env.BREWFORGE_BRAND_ALL_ROUTES !== 'true', 'Explicit read-only full menu review')
  test.setTimeout(600_000)
  const actors = new Actors(browser)
  const observations: unknown[] = []
  for (const role of ['admin', 'rdspec', 'rdmanager', 'trainer', 'trainingmgr', 'trainee', 'branchmgr', 'auditor']) {
    const page = await actors.page(role)
    const errors: string[] = []
    page.on('pageerror', e => errors.push(e.message))
    await expect(page.locator('.sidebar-nav')).toBeVisible()
    const routes = await page.locator('.sidebar-nav a').evaluateAll(links => links.map(a => (a as HTMLAnchorElement).pathname))
    expect(routes.length).toBeGreaterThan(0)
    for (const route of routes) {
      await page.goto(route)
      await expect(page.locator('main h1').first(), role + route).toBeVisible()
      await expect(page.getByRole('status').filter({ hasText: /Đang (tải|cập nhật)/ })).toHaveCount(0)
      for (const width of widths) {
        await page.setViewportSize({ width, height: 1000 })
        await fits(page)
      }
      observations.push({ role, route, result: 'PASS_LIVE_UI_READ', widths })
    }
    expect(errors, role).toEqual([])
    console.log('Reviewed role menu:', role, routes.length)
    await page.context().close()
  }
  fs.mkdirSync('test-results/brand-cream', { recursive: true })
  fs.writeFileSync('test-results/brand-cream/menus.json', JSON.stringify({ observations, scope: 'Live menu and layout review; not a CRUD or full business acceptance result' }, null, 2))
})

test('mobile drawer releases the background when resized to desktop', async ({ browser }) => {
  const actors = new Actors(browser), page = await actors.page('branchmgr')
  await page.setViewportSize({ width: 360, height: 1000 })
  await page.getByRole('button', { name: 'Mở menu', exact: true }).click()
  await expect(page.locator('aside[aria-modal=true]')).toBeVisible()
  expect(await page.locator('#main-content').evaluate(e => !!e.closest('[inert]'))).toBe(true)
  await page.setViewportSize({ width: 1000, height: 1000 })
  await expect(page.locator('aside[aria-modal=true]')).toHaveCount(0)
  expect(await page.locator('#main-content').evaluate(e => !!e.closest('[inert]'))).toBe(false)
  await actors.close()
})

test('owned live role consumers: responsive, navigation, F5, modal and logout', async ({ browser }) => {
  test.setTimeout(240_000)
  const actors = new Actors(browser)
  const observations: unknown[] = []
  for (const [role, routes] of [
    ['rdspec', ['/rd-specialist/recipes', '/rd-specialist/versions/18']],
    ['trainer', ['/trainer/courses', '/trainer/courses/10']],
    ['trainingmgr', ['/training-manager/workshops', '/training-manager/assignments']],
    ['branchmgr', ['/store-manager/branch-inventory', '/store-manager/sales', '/store-manager/branch-audits']],
    ['rdmanager', ['/rd-manager/pilots', '/rd-manager/training-progress']],
    ['admin', ['/admin/notifications', '/admin/account']],
  ] as const) {
    const page = await actors.page(role)
    const errors: string[] = []
    page.on('pageerror', e => errors.push(e.message))
    if (role === 'rdspec') {
      await page.goto('/rd-specialist/recipes')
      const opener = page.getByRole('button', { name: 'Thêm mới', exact: true })
      await opener.click()
      const dialog = page.getByRole('dialog')
      await expect(dialog).toBeVisible()
      expect(await page.locator('.workspace-header').evaluate(e => !!e.closest('[inert]'))).toBe(true)
      await dialog.locator('#name').fill('Kiểm tra giữ bản nháp với tên tiếng Việt dài')
      await dialog.locator('button[type=submit]').click()
      await expect(dialog.locator('[aria-invalid=true]').first()).toBeVisible()
      await expect(dialog.locator('#name')).toHaveValue('Kiểm tra giữ bản nháp với tên tiếng Việt dài')
      page.once('dialog', d => d.accept())
      await page.keyboard.press('Escape')
      await expect(dialog).toHaveCount(0)
      await expect(opener).toBeFocused()
      expect(await page.locator('.workspace-header').evaluate(e => !!e.closest('[inert]'))).toBe(false)
    }
    for (const route of routes) {
      await page.goto(route)
      await expect(page.locator('main h1')).toBeVisible()
      await expect(page.getByRole('status').filter({ hasText: /Đang (tải|cập nhật)/ })).toHaveCount(0)
      for (const width of widths) {
        await page.setViewportSize({ width, height: 1000 })
        await fits(page)
      }
      observations.push({ role, route, widths, result: 'PASS_LIVE_UI_READ' })
    }
    await page.reload()
    await expect(page.locator('main h1')).toBeVisible()
    await page.getByRole('button', { name: 'Mở menu', exact: true }).click()
    await expect(page.locator('.drawer-close')).toBeFocused()
    expect(await page.locator('#main-content').evaluate(e => !!e.closest('[inert]'))).toBe(true)
    await page.keyboard.press('Escape')
    await expect(page.getByRole('button', { name: 'Mở menu', exact: true })).toBeFocused()
    await page.setViewportSize({ width: 1440, height: 1000 })
    await expect(page.locator('.workspace-sidebar')).toHaveCSS('background-color', 'rgb(59, 36, 24)')
    await expect(page.locator('body')).toHaveCSS('background-color', 'rgb(242, 232, 218)')
    await page.getByRole('button', { name: 'Đăng xuất', exact: true }).click()
    await expect(page).toHaveURL(/\/login$/)
    expect(errors, role).toEqual([])
  }
  fs.mkdirSync('test-results/brand-cream', { recursive: true })
  fs.writeFileSync('test-results/brand-cream/consumers.json', JSON.stringify({ observations, scope: 'Read-only UI traversal; no business mutation or full acceptance replay claimed' }, null, 2))
  await actors.close()
})
