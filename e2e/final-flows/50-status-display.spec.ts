import { test, expect } from '@playwright/test'
import { isolatedLogin } from './followup-fixtures.js'

test('ISOLATED audit table and detail status are transparent and readable at four widths', async ({ page }) => {
  await isolatedLogin(page, 'QUALITY_AUDITOR', path => {
    const audit = { id: 501, branchId: 1, recipeVersionId: 1, result: 'FAILED', score: 50, auditedAt: '2026-11-25T00:00:00Z', items: [] }
    if (path === '/branch-audits') return { items: [audit, { ...audit, id: 502, result: 'PASSED' }], total: 2, page: 1, size: 20 }
    if (path === '/branch-audits/501') return audit
  })
  await page.goto('/quality-auditor/branch-audits')
  const tableStatus = page.locator('tbody td').filter({ hasText: /^Không đạt$/ }).first()
  await expect(tableStatus).toBeVisible()
  const before = await tableStatus.locator('span').first().evaluate(el => ({ background: getComputedStyle(el).backgroundColor, tag: el.tagName, classes: el.className }))
  console.log('Computed audit status: ' + JSON.stringify(before))
  expect(before.background).toBe('rgba(0, 0, 0, 0)')
  for (const width of [1440,768,390,360]) {
    await page.setViewportSize({ width, height: 1000 })
    await expect(tableStatus.locator('svg')).toHaveCount(1)
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true)
  }
  await page.goto('/quality-auditor/branch-audits/501')
  await expect(page.locator('.record-summary')).toContainText('Không đạt')
  await expect(page.locator('.record-summary .status-label svg').first()).toHaveAttribute('aria-hidden', 'true')
  for (const width of [1440,768,390,360]) {
    await page.setViewportSize({ width, height: 1000 })
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true)
  }
})

test('ISOLATED domain status matrix keeps icons, contrast, unknown fallback and non-status controls', async ({ page }) => {
  await isolatedLogin(page, 'ADMIN', () => undefined)
  await page.evaluate(async () => {
    const react = await import(/* @vite-ignore */ String('/node_modules/.vite/deps/react.js'))
    const renderer = await import(/* @vite-ignore */ String('/node_modules/.vite/deps/react-dom_client.js'))
    const { createElement: h } = react.default ?? react
    const { createRoot } = renderer.default ?? renderer
    const { DataTable, DataView } = await import(/* @vite-ignore */ String('/src/components/common/DataView.tsx'))
    const cases = [
      ['audit','PASSED'], ['audit','FAILED'], ['account','ACTIVE'], ['account','INACTIVE'],
      ['course','PENDING_APPROVAL'], ['enrollment','LOCKED'], ['enrollment','CLOSED'], ['enrollment','ELIGIBLE'],
      ['certificate','NEEDS_RECERT'], ['schedule','COMPLETED'], ['obligation','EXEMPTED'],
      ['pilot','ENDED'], ['launch','LIVE'], ['import','PROCESSING'], ['course','FUTURE_VALUE'],
    ]
    const mount = document.createElement('section'); mount.id = 'status-matrix'; document.querySelector('main')!.append(mount)
    createRoot(mount).render(h('div', {}, ...cases.map(([domain,status]) => h('section', { key: domain + status, 'data-status-case': domain + '-' + status, className: 'panel mb-4' }, h(DataTable, { data: [{ status }], columns: ['status'], domain }), h(DataView, { value: { status }, domain }))), h('section', { className: 'panel' }, h(DataView, { value: { status: { unexpected: 'DO_NOT_RENDER_OBJECT' } } })), h('span', { className: 'badge', 'data-category': true }, 'PRODUCT'), h('button', { 'data-control': true }, 'Button'), h('input', { 'data-control': true }), h('a', { href: '#main-content', 'data-control': true }, 'Link')))
  })
  await expect(page.locator('#status-matrix .status-label')).toHaveCount(31)
  await expect(page.locator('#status-matrix')).not.toContainText('DO_NOT_RENDER_OBJECT')
  for (const width of [1440,768,390,360]) {
    await page.setViewportSize({ width, height: 1000 })
    const results = await page.locator('#status-matrix .status-label').evaluateAll(elements => elements.map(el => {
      const css = getComputedStyle(el), icon = el.querySelector('svg')!, text = el.querySelector('.status-label__text')!
      const ir = icon.getBoundingClientRect(), tr = text.getBoundingClientRect()
      const luminance = (color: string) => {
        const rgb = color.match(/[\d.]+/g)!.slice(0,3).map(Number).map(c => { const v = c / 255; return v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4 })
        return rgb[0] * .2126 + rgb[1] * .7152 + rgb[2] * .0722
      }
      const fg = luminance(css.color), bg = luminance(getComputedStyle(el.closest('.panel')!).backgroundColor)
      return { background: css.backgroundColor, border: css.borderWidth, shadow: css.boxShadow, gap: css.gap, iconSize: ir.width, aligned: Math.abs(ir.y + ir.height / 2 - tr.y - tr.height / 2) < 1, ratio: (Math.max(fg,bg)+.05)/(Math.min(fg,bg)+.05) }
    }))
    for (const result of results) {
      expect(result.background).toBe('rgba(0, 0, 0, 0)'); expect(result.border).toBe('0px'); expect(result.shadow).toBe('none')
      expect(result.gap).toBe('6px'); expect(result.iconSize).toBe(15); expect(result.aligned).toBe(true); expect(result.ratio).toBeGreaterThanOrEqual(4.5)
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true)
  }
  await expect(page.locator('[data-status-case="course-FUTURE_VALUE"]')).toContainText('Chưa xác định')
  await expect(page.locator('[data-status-case="schedule-COMPLETED"]')).toContainText('Hoàn tất lịch')
  await expect(page.locator('[data-status-case="enrollment-CLOSED"] .status-label--success')).toHaveCount(0)
  await expect(page.locator('#status-matrix .status-label[role], #status-matrix .status-label[aria-live]')).toHaveCount(0)
  await expect(page.locator('[data-control] .status-label, [data-category] .status-label')).toHaveCount(0)
  await expect(page.locator('[data-category]')).toHaveClass('badge')
  await page.goto('/')
  await expect(page.locator('.landing-page')).toBeVisible()
  await expect(page.locator('.landing-page .status-label')).toHaveCount(0)
})

test('ISOLATED status registry covers wire domains without classifying counters or categories', async ({ page }) => {
  await page.goto('/login')
  const result = await page.evaluate(async () => {
    const { statusPresentation, isStatusField } = await import(/* @vite-ignore */ String('/src/components/common/statusPresentation.ts'))
    const contracts = await import(/* @vite-ignore */ String('/src/services/backend/contracts.ts'))
    const names = ['AssignmentStage','AttendanceStatus','AuditResult','BranchStatus','CatalogStatus','CertificateStatus','ClassState','CorrectiveActionStatus','CourseState','EnrollmentState','ModuleState','ObligationStatus','PilotBranchState','PilotState','RecipeStatus','ScheduleStatus','SkillStatus','UserStatus','Verdict','VersionState']
    return {
      unmapped: names.flatMap(name => (contracts[name + 'Values'] as string[]).filter(value => statusPresentation(value).label === 'Chưa xác định').map(value => name + '.' + value)),
      closed: statusPresentation('CLOSED','correctiveAction'), locked: statusPresentation('LOCKED','enrollment'),
      schedule: statusPresentation('COMPLETED','schedule'), assignment: statusPresentation('COMPLETED','assignment'),
      inactive: statusPresentation('INACTIVE','account'), exempt: statusPresentation('EXEMPTED','obligation'),
      unknown: [null, { status: 'PASSED' }, 'FUTURE'].map(value => statusPresentation(value)),
      counters: ['resultCount','certifiedCount','courseType','category','failed'].map(isStatusField),
    }
  })
  expect(result.unmapped).toEqual([])
  expect(result.closed.tone).toBe('neutral'); expect(result.locked.tone).toBe('warning')
  expect(result.schedule.label).toBe('Hoàn tất lịch'); expect(result.assignment.label).toBe('Hoàn thành')
  expect(result.inactive.tone).toBe('neutral'); expect(result.exempt.tone).toBe('neutral')
  expect(result.unknown.every(status => status.tone === 'neutral')).toBe(true)
  expect(result.counters).toEqual([false,false,false,false,false])
})
