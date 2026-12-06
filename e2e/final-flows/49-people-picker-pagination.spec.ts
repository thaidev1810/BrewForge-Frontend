import { test, expect } from '@playwright/test'
import { isolatedLogin } from './followup-fixtures.js'

test('ISOLATED clearing a pending people search cannot reset the next page or lose selection', async ({ page }) => {
  await isolatedLogin(page, 'TRAINING_MANAGER', path => {
    if (path === '/courses') return { items: [{ id: 111, title: 'TEST_ONLY product', courseType: 'PRODUCT', state: 'PUBLISHED' }], total: 1 }
    if (path === '/branches') return { items: [{ id: 1, name: 'TEST_ONLY branch', status: 'ACTIVE' }], total: 1 }
  })
  const people = Array.from({ length: 23 }, (_, i) => ({ id: i + 1, fullName: 'TEST_ONLY_' + String(i + 1).padStart(3, '0'), username: 'TEST_ONLY_' + (i + 1), active: true, role: 'TRAINEE', branchId: 1 }))
  await page.route('**/api/v1/users/lookup*', route => {
    const url = new URL(route.request().url()), q = url.searchParams.get('q') || '', ids = url.searchParams.get('ids'), current = Number(url.searchParams.get('page') || 1)
    const rows = people.filter(p => ids ? ids.split(',').includes(String(p.id)) : p.fullName.includes(q))
    return route.fulfill({ json: { items: ids ? rows : rows.slice((current - 1) * 20, current * 20), total: rows.length, page: current, size: 20 } })
  })
  await page.goto('/training-manager/assignments')
  await page.getByRole('button', { name: 'Thêm mới', exact: true }).click()
  await page.getByRole('dialog').getByLabel('Khóa học', { exact: true }).selectOption('111')
  await page.getByRole('dialog').getByLabel('Chi nhánh', { exact: true }).selectOption('1')
  const picker = page.locator('[data-field="employeeIds"]'), search = picker.getByPlaceholder('Tìm tên hoặc tên đăng nhập…')
  await picker.locator('input[type=checkbox][value="1"]').check()
  await expect(picker.getByText('Trang 1 · 23 người', { exact: true })).toBeVisible()
  await page.clock.install()
  await search.fill('TEST_ONLY_001')
  await search.fill('')
  await picker.getByRole('button', { name: 'Trang nhân viên sau', exact: true }).click()
  await page.clock.fastForward(350)
  await expect(picker.getByText('Trang 2 · 23 người', { exact: true })).toBeVisible()
  await expect(picker.getByText('Đã chọn 1 người', { exact: false })).toBeVisible()
  await picker.locator('input[type=checkbox][value="23"]').check()
  await expect(picker.getByText('Đã chọn 2 người', { exact: false })).toBeVisible()
})
