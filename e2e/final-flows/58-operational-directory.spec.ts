import { test, expect } from '@playwright/test'
import fs from 'node:fs'
import process from 'node:process'
import { Actors, api } from './harness.js'

test('OPERATIONS actual directory page2 preserves two named selections and duplicate receipt', async ({ browser }, info) => {
  test.skip(process.env.E2E_USE_ISOLATED_HOST !== 'true', 'Dedicated operational test database only')
  test.setTimeout(150_000)
  const s = JSON.parse(fs.readFileSync(process.env.E2E_PRODUCT_LEDGER!, 'utf8'))
  const file = 'e2e-private/' + (process.env.E2E_OPERATIONS_PREFIX || 'operations') + '-directory-20261125.json'
  const state = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : { userIds: [] }
  const actors = new Actors(browser, String(info.project.use.baseURL), process.env.E2E_PRODUCT_OPERATIONS)
  try {
    const admin = await actors.login('ADMIN'), tm = await actors.login('TRAINING_MANAGER')
    const lookup = await api(tm, 'UserLookup.Lookup', {}, undefined, { branchId: s.ids.branch, page: 1, size: 20, includeInactive: false })
    expect(lookup.ok).toBe(true)
    for (let index = Number(lookup.data.total); index < 22; index++) {
      const username = 'opsdir_' + Date.now().toString(36) + '_' + index
      const created = await api(admin, 'Users.Create', {}, { username, password: process.env.E2E_NEW_TEST_PASSWORD, email: username + '@example.invalid', fullName: 'Synthetic directory Z ' + index, role: 'TRAINER', branchId: s.ids.branch }); expect(created.ok).toBe(true)
      state.userIds.push(created.data.id); fs.writeFileSync(file, JSON.stringify(state, null, 2))
    }
    await tm.goto('/training-manager/assignments'); await tm.getByRole('button', { name: 'Thêm mới', exact: true }).click()
    await tm.getByRole('dialog').getByRole('combobox', { name: 'Khóa học', exact: true }).selectOption(String(s.ids.course))
    await tm.getByRole('dialog').getByRole('combobox', { name: 'Chi nhánh', exact: true }).selectOption(String(s.ids.branch))
    const picker = tm.locator('[data-field="employeeIds"]'), search = picker.getByPlaceholder('Tìm tên hoặc tên đăng nhập…')
    await search.fill('pd' + s.runId.split('_').at(-1) + '_u0')
    await picker.locator(`input[type=checkbox][value="${s.users[0].id}"]`).check()
    await search.fill('')
    await expect(picker.getByRole('button', { name: 'Trang nhân viên sau', exact: true })).toBeEnabled()
    await picker.getByRole('button', { name: 'Trang nhân viên sau', exact: true }).click()
    await expect(picker.getByText('Trang 2', { exact: false })).toBeVisible()
    await expect(picker.getByText('Đã chọn 1 người', { exact: false })).toBeVisible()
    await search.fill('pd' + s.runId.split('_').at(-1) + '_u1')
    await picker.locator(`input[type=checkbox][value="${s.users[1].id}"]`).check()
    await expect(picker.getByText('Đã chọn 2 người', { exact: false })).toBeVisible()
    tm.once('dialog', dialog => dialog.accept())
    const pending = tm.waitForResponse(r => r.request().method() === 'POST' && new URL(r.url()).pathname.endsWith('/assignments'))
    await tm.getByRole('dialog').locator('button[type=submit]').click()
    const response = await pending; expect(response.status()).toBe(201)
    expect(response.request().postDataJSON().employeeIds.sort()).toEqual(s.users.slice(0,2).map((u: { id: number }) => u.id).sort())
    const receipt = await response.json(); expect(receipt.enrollmentIds).toEqual([]); expect(receipt.skipped).toEqual([])
    expect(receipt.alreadyEnrolled.sort()).toEqual(s.users.slice(0,2).map((u: { id: number }) => u.id).sort())
    Object.assign(state, { result: 'PASS_ISOLATED', execution: 'actual UI/HTTP with isolated PostgreSQL', selectedUserIds: s.users.slice(0,2).map((u: { id: number }) => u.id), assertions: ['real directory contains a second page', 'selection survives clear/page2/search', 'submitted IDs match named selections', 'duplicate receipt creates no enrollment'] })
    fs.writeFileSync(file, JSON.stringify(state, null, 2))
  } finally { await actors.close() }
})
