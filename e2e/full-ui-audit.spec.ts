import { test, expect, type Page } from '@playwright/test'
import fs from 'node:fs'
import process from 'node:process'
import { Actors, dir } from './inventory54.helpers.js'

const widths = [1440, 768, 390, 360]
type Finding = { route: string; width: number; kind: string; detail: unknown }

async function inspect(page: Page) {
  return page.evaluate(() => {
    const visible = (e: Element) => e.getClientRects().length > 0 && getComputedStyle(e).visibility !== 'hidden'
    const controls = [...document.querySelectorAll<HTMLInputElement>('main input,main select,main textarea')].filter(e => visible(e) && !e.disabled && e.type !== 'hidden')
    const unlabelled = controls.filter(e => !e.getAttribute('aria-label') && !e.getAttribute('aria-labelledby') && !e.labels?.length).map(e => ({ tag: e.tagName, id: e.id, type: e.type }))
    const unnamedButtons = [...document.querySelectorAll<HTMLButtonElement>('button')].filter(e => visible(e) && !e.disabled && !e.textContent?.trim() && !e.getAttribute('aria-label') && !e.title && !e.querySelector('img[alt]')).map(e => ({ class: e.className, id: e.id }))
    const header = document.querySelector('.workspace-header')?.getBoundingClientRect()
    const main = document.querySelector('main')?.getBoundingClientRect()
    const canvas = document.createElement('canvas'), ctx = canvas.getContext('2d', { willReadFrequently: true })!
    canvas.width = canvas.height = 1
    const cache = new Map<string, number[]>()
    const color = (value: string) => {
      if (!cache.has(value)) { ctx.clearRect(0, 0, 1, 1); ctx.fillStyle = value; ctx.fillRect(0, 0, 1, 1); cache.set(value, [...ctx.getImageData(0, 0, 1, 1).data].map((v, i) => i === 3 ? v / 255 : v)) }
      return cache.get(value)!
    }
    const blend = (front: number[], back: number[]) => front.slice(0, 3).map((v, i) => v * front[3] + back[i] * (1 - front[3])).concat(1)
    const luminance = (rgb: number[]) => rgb.slice(0, 3).map(v => v / 255).map(v => v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4).reduce((s, v, i) => s + v * [.2126, .7152, .0722][i], 0)
    const contrastFailures: unknown[] = []
    for (const e of document.querySelectorAll('main *, .workspace-header *, .workspace-sidebar *')) {
      const rect = e.getBoundingClientRect()
      if (!visible(e) || rect.width < 2 || rect.height < 2 || e.closest('[aria-hidden=true],:disabled') || ![...e.childNodes].some(n => n.nodeType === Node.TEXT_NODE && n.textContent?.trim())) continue
      const chain: CSSStyleDeclaration[] = []
      for (let a: Element | null = e; a; a = a.parentElement) chain.push(getComputedStyle(a))
      if (chain.some(s => s.backgroundImage !== 'none' || Number(s.opacity) < .99)) continue
      let background = [255, 255, 255, 1]
      for (const style of chain.toReversed()) background = blend(color(style.backgroundColor), background)
      const style = chain[0], foreground = blend(color(style.color), background)
      const values = [luminance(foreground), luminance(background)].sort((a, b) => b - a)
      const ratio = (values[0] + .05) / (values[1] + .05)
      const minimum = parseFloat(style.fontSize) >= 24 || parseFloat(style.fontSize) >= 18.66 && Number(style.fontWeight) >= 700 ? 3 : 4.5
      if (ratio + .02 < minimum) contrastFailures.push({ tag: e.tagName, id: e.id, class: e.getAttribute('class'), text: e.textContent?.trim().slice(0, 50).replace(/\S+@\S+/g, '[email]'), color: style.color, background: background.slice(0, 3), ratio: Math.round(ratio * 100) / 100, minimum })
    }
    return { viewport: innerWidth, document: document.documentElement.scrollWidth, unlabelled, unnamedButtons, contrastFailures, headerOverlap: header && main ? Math.max(0, header.bottom - main.top) : 0 }
  })
}

for (const role of ['admin', 'rdspec', 'rdmanager', 'trainer', 'trainingmgr', 'trainee', 'branchmgr', 'auditor']) {
  test('full page UI audit: ' + role, async ({ browser }) => {
    test.skip(process.env.E2E_FULL_UI !== 'true', 'Explicit full isolated review')
    test.setTimeout(600_000)
    const actors = new Actors(browser), page = await actors.page(role)
    const findings: Finding[] = [], pages: unknown[] = []
    const errors: string[] = []
    page.on('pageerror', e => errors.push(e.message.slice(0, 200)))
    await expect(page.locator('.sidebar-nav')).toBeVisible()
    const routes = await page.locator('.sidebar-nav a').evaluateAll(a => a.map(link => (link as HTMLAnchorElement).pathname))
    for (const route of routes) {
      try {
        await page.setViewportSize({ width: 1440, height: 1000 })
        await page.goto(route)
        await expect(page.locator('main h1').first()).toBeVisible()
        await expect(page.getByRole('status').filter({ hasText: /Đang (tải|cập nhật)/ })).toHaveCount(0)
        for (const width of widths) {
          await page.setViewportSize({ width, height: 1000 })
          const observation = await inspect(page)
          if (observation.document > width + 2) findings.push({ route, width, kind: 'page-overflow', detail: observation.document })
          if (observation.headerOverlap > 1) findings.push({ route, width, kind: 'header-overlap', detail: observation.headerOverlap })
          if (observation.unlabelled.length) findings.push({ route, width, kind: 'unlabelled-fields', detail: observation.unlabelled })
          if (observation.unnamedButtons.length) findings.push({ route, width, kind: 'unnamed-buttons', detail: observation.unnamedButtons })
          if (observation.contrastFailures.length) findings.push({ route, width, kind: 'text-contrast', detail: observation.contrastFailures })
        }
        const create = page.getByRole('button', { name: 'Thêm mới', exact: true })
        if (await create.count() && await create.isEnabled()) {
          await create.click()
          const dialog = page.getByRole('dialog')
          await expect(dialog).toBeVisible()
          const observation = await inspect(page)
          if (observation.document > 362) findings.push({ route, width: 360, kind: 'modal-page-overflow', detail: observation.document })
          await page.keyboard.press('Tab')
          expect(await dialog.evaluate(e => e.contains(document.activeElement))).toBe(true)
          await page.keyboard.press('Escape')
          await expect(dialog).toHaveCount(0)
          await expect(create).toBeFocused()
        }
        pages.push({ route, widths, result: 'REVIEWED' })
      } catch (e) {
        findings.push({ route, width: 0, kind: 'interaction-failure', detail: String(e).slice(0, 600) })
        page.once('dialog', d => d.accept())
      }
    }
    await page.setViewportSize({ width: 1440, height: 1000 })
    await page.getByRole('button', { name: 'Đăng xuất', exact: true }).click()
    await expect(page).toHaveURL(/\/login$/)
    await page.reload()
    await expect(page.locator('#username')).toBeVisible()
    await page.goto(routes[0])
    await expect(page).toHaveURL(/\/login$/)
    if (errors.length) findings.push({ route: 'role-session', width: 0, kind: 'page-error', detail: errors })
    fs.mkdirSync(dir + '/page-audit', { recursive: true })
    fs.writeFileSync(dir + '/page-audit/' + role + '.json', JSON.stringify({ role, pages, findings, logout: 'Actual logout, reload and protected route return to login', scope: 'Actual menu pages, labelled controls, four widths, modal keyboard/Escape/focus. Separate functional cases verify writes.' }, null, 2))
    await actors.close()
    expect(findings.length, 'Detailed findings are stored in the owned page-audit JSON.').toBe(0)
  })
}
