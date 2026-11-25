import { test, expect } from '@playwright/test'
import { isolatedLogin } from './followup-fixtures.js'

const widths = [1440, 768, 390, 360]

test('ISOLATED merged landing cleans up; login validates and fits four widths', async ({ page }) => {
  const errors: string[] = []
  page.on('pageerror', error => errors.push(error.message))
  await page.route('**/api/v1/**', route => route.abort())
  for (const width of widths) {
    await page.setViewportSize({ width, height: 1000 })
    await page.goto('/')
    await expect(page.locator('.landing-page')).toBeVisible()
    await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true)
    await page.goto('/login')
    await expect(page.locator('#username')).toBeVisible()
    expect(await page.evaluate(() => !document.body.classList.contains('landing-active'))).toBe(true)
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true)
    await page.getByRole('button', { name: 'Đăng nhập', exact: true }).click()
    await expect(page.locator('[aria-invalid=true]')).toHaveCount(2)
    await page.getByRole('button', { name: 'Hiện mật khẩu', exact: true }).click()
    await expect(page.locator('#password')).toHaveAttribute('type', 'text')
  }
  expect(errors).toEqual([])
})

test('ISOLATED merged roles keep navigation; unavailable AI makes no calls', async ({ browser }) => {
  test.setTimeout(120_000)
  for (const role of ['ADMIN','RD_SPECIALIST','RD_MANAGER','TRAINER','TRAINING_MANAGER','QUALITY_AUDITOR','BRANCH_MANAGER','TRAINEE']) {
    const context = await browser.newContext()
    const page = await context.newPage()
    const requests: string[] = []
    page.on('request', request => { if (new URL(request.url()).pathname.startsWith('/api/v1/intelligence/')) requests.push(request.url()) })
    await isolatedLogin(page, role, () => undefined)
    const prefix = new URL(page.url()).pathname.replace('/dashboard', '')
    for (const width of widths) {
      await page.setViewportSize({ width, height: 1000 })
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true)
      if (width < 768) {
        await page.getByRole('button', { name: 'Mở menu', exact: true }).click()
        await expect(page.getByRole('dialog', { name: 'Không gian làm việc' })).toBeVisible()
        await page.keyboard.press('Escape')
        await expect(page.getByRole('button', { name: 'Mở menu', exact: true })).toBeFocused()
      }
    }
    if (['ADMIN','RD_MANAGER','BRANCH_MANAGER'].includes(role)) {
      await page.goto(prefix + '/finance-ai')
      await expect(page.getByRole('status')).toContainText('chưa được hỗ trợ')
    }
    if (['ADMIN','RD_SPECIALIST','RD_MANAGER','TRAINER'].includes(role)) {
      await page.goto(prefix + '/sensory-lab')
      await expect(page.getByRole('status')).toContainText('chưa được hỗ trợ')
    }
    await page.reload()
    await expect(page.getByRole('button', { name: 'Đăng xuất', exact: true })).toBeVisible()
    expect(requests).toEqual([])
    await context.close()
  }
})
