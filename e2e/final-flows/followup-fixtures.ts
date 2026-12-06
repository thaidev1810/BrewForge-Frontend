import type { Page } from '@playwright/test'
export async function isolatedLogin(page: Page, role: string, handler: (path: string, method: string) => unknown) {
  await page.route('**/api/v1/**', async route => {
    const path = new URL(route.request().url()).pathname.replace('/api/v1', ''), method = route.request().method()
    const user = { id: 987, username: 'TEST_ONLY', fullName: 'TEST_ONLY', email: 'test@example.invalid', role, branchId: null, status: 'ACTIVE', permissions: [] }
    const data = path === '/auth/login' ? { accessToken: 'TEST_ONLY', refreshToken: 'TEST_ONLY', user } : path === '/auth/me' ? user : path.endsWith('/unread-count') ? { count: 0 } : handler(path, method)
    if (data && typeof data === 'object' && '__abort' in data) { await route.abort('timedout'); return }
    if (data && typeof data === 'object' && '__status' in data && '__body' in data) {
      await route.fulfill({ status: Number(data.__status), contentType: 'application/json', body: JSON.stringify(data.__body) }); return
    }
    await route.fulfill({ status: data && typeof data === 'object' && 'rule' in data ? 409 : 200, contentType: 'application/json', body: JSON.stringify(data ?? { items: [], total: 0, page: 1, size: 20 }) })
  })
  await page.goto('/login'); await page.locator('#username').fill('TEST_ONLY'); await page.locator('#password').fill('TEST_ONLY')
  await page.getByRole('button', { name: 'Đăng nhập', exact: true }).click(); await page.waitForURL('**/dashboard')
}
