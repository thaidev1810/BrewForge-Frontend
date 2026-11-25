import { test, expect, chromium } from '@playwright/test'
import fs from 'node:fs'
import path from 'node:path'
import process from 'node:process'
import { loginAsRole } from '../helpers/auth.js'

test('RETEST actual Chromium tab zoom200 percent keeps table detail and dialog usable', async () => {
  test.skip(process.env.E2E_OPERATIONS_PREFIX !== 'retest-20261125', 'Dedicated isolated host and browser profile only')
  test.setTimeout(90_000)
  const extension = path.resolve('e2e-private/retest-20261125-zoom-extension')
  fs.mkdirSync(extension, { recursive: true })
  fs.writeFileSync(path.join(extension, 'manifest.json'), JSON.stringify({ manifest_version: 3, name: 'BrewForge localhost native zoom test', version: '1.0', permissions: ['tabs'], host_permissions: ['http://localhost:5177/*'], background: { service_worker: 'worker.js' } }))
  fs.writeFileSync(path.join(extension, 'worker.js'), 'chrome.runtime.onInstalled.addListener(() => {});')
  const context = await chromium.launchPersistentContext('', { channel: 'chromium', headless: true, baseURL: process.env.E2E_BASE_URL, viewport: { width: 1440, height: 1000 }, args: [`--disable-extensions-except=${extension}`, `--load-extension=${extension}`] })
  try {
    const worker = context.serviceWorkers()[0] || await context.waitForEvent('serviceworker')
    const page = context.pages()[0] || await context.newPage()
    expect((await loginAsRole(page, 'TRAINER')).ok).toBe(true)
    await expect(page.locator('.workspace-header')).toBeVisible()
    const before = await page.evaluate(() => ({ width: innerWidth, dpr: devicePixelRatio }))
    const zoom = await worker.evaluate(async origin => {
      // chrome.tabs.setZoom is native browser tab zoom. No CSS zoom, viewport or DPR emulation.
      const api = (globalThis as unknown as { chrome: { tabs: { query(input: object): Promise<{ id: number; url?: string }[]>; setZoom(id: number, factor: number): Promise<void>; getZoom(id: number): Promise<number> } } }).chrome
      const tabs = await api.tabs.query({})
      const target = tabs.find(tab => tab.url?.startsWith(origin))!
      await api.tabs.setZoom(target.id, 2)
      return { tabId: target.id, factor: await api.tabs.getZoom(target.id) }
    }, String(process.env.E2E_BASE_URL))
    expect(zoom.factor).toBe(2)
    await expect.poll(() => page.evaluate(() => innerWidth)).toBeLessThan(before.width)
    const s = JSON.parse(fs.readFileSync(process.env.E2E_PRODUCT_LEDGER!, 'utf8'))
    for (const route of ['/trainer/courses', '/trainer/courses/' + s.ids.course, '/trainer/assessment/' + s.ids.enrollment0]) {
      await page.goto(route)
      await expect(page.locator('.workspace-header')).toBeVisible()
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true)
    }
    await page.goto('/trainer/courses')
    const add = page.getByRole('button', { name: 'Thêm mới', exact: true })
    await add.click(); await expect(page.getByRole('dialog')).toBeVisible()
    await expect(page.getByRole('dialog').locator('button[type=submit]')).toBeInViewport()
    await page.keyboard.press('Escape'); await expect(page.getByRole('dialog')).toHaveCount(0); await expect(add).toBeFocused()
    const after = await page.evaluate(() => ({ width: innerWidth, dpr: devicePixelRatio }))
    fs.writeFileSync('e2e-private/retest-20261125-zoom-20261125.json', JSON.stringify({ result: 'PASS_ISOLATED', execution: 'actual native Chromium tabs.setZoom/getZoom in a separate ephemeral profile', requested: 2, actual: zoom.factor, before, after, assertions: ['browser returned actual zoom factor2', 'CSS viewport changed from native zoom, not setViewportSize/CSS scaling', 'table/detail/assessment have no whole-page horizontal overflow', 'dialog submit visible and Escape restores focus'], screenshots: false }, null, 2))
  } finally { await context.close() }
})
