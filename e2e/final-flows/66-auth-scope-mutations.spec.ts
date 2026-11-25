import { test, expect } from '@playwright/test'
import fs from 'node:fs'
import process from 'node:process'
import { Actors, api } from './harness.js'

test('RETEST own account role branch password inactive changes revoke stale sessions and reject old credentials', async ({ browser }, info) => {
  test.skip(process.env.E2E_USE_ISOLATED_HOST !== 'true', 'Dedicated isolated authentication-only account')
  test.setTimeout(150_000)
  const actors = new Actors(browser, String(info.project.use.baseURL), process.env.E2E_PRODUCT_OPERATIONS)
  let stage = 'create auth-only account'
  try {
    const admin = await actors.login('ADMIN')
    const username = 'retestauth_' + Date.now().toString(36), password = process.env.E2E_NEW_TEST_PASSWORD!, changedPassword = password + 'b'
    const profile = { username, email: username + '@example.invalid', fullName: 'Synthetic authentication regression', role: 'TRAINER', branchId: 1 }
    const created = await api(admin, 'Users.Create', {}, { ...profile, password }); expect(created.ok).toBe(true)
    const id = Number(created.data.id)
    const first = await actors.loginGenerated(username, password, '/trainer/dashboard')
    stage = 'branch mutation revokes previous session'
    expect((await api(admin, 'Users.Update', { id }, { ...profile, branchId: 2 })).ok).toBe(true)
    const stale = await api(first, 'Auth.Me'); expect(stale.status).toBe(401)
    await first.reload(); await expect(first).toHaveURL(/\/login/)
    const second = await actors.loginGenerated(username, password, '/trainer/dashboard')
    const current = await api(second, 'Auth.Me'); expect(current.ok).toBe(true); expect(current.data.branchId).toBe(2)
    stage = 'role mutation revokes previous role'
    expect((await api(admin, 'Users.Update', { id }, { ...profile, branchId: 2, role: 'TRAINEE' })).ok).toBe(true)
    expect((await api(second, 'Auth.Me')).status).toBe(401)
    const trainee = await actors.loginGenerated(username, password, '/barista/dashboard')
    expect((await api(trainee, 'Auth.Me')).data.role).toBe('TRAINEE')
    expect((await api(trainee, 'Courses.Create', {}, { title: 'Unauthorized auth test', courseType: 'PRODUCT', recipeVersionId: 1 })).status).toBe(403)
    stage = 'password mutation revokes session'
    expect((await api(admin, 'Users.Update', { id }, { ...profile, branchId: 2, role: 'TRAINEE', password: changedPassword })).ok).toBe(true)
    expect((await api(trainee, 'Auth.Me')).status).toBe(401)
    const active = await actors.loginGenerated(username, changedPassword, '/barista/dashboard')
    stage = 'inactive account cannot retain access'
    expect((await api(admin, 'Users.Update', { id }, { ...profile, branchId: 2, role: 'TRAINEE', status: 'INACTIVE' })).ok).toBe(true)
    expect((await api(active, 'Auth.Me')).status).toBe(401)
    await active.reload(); await expect(active).toHaveURL(/\/login/)
    // Direct actual login requests are evaluated inside the authenticated browser environment;
    // only HTTP status leaves it. Never serialize request credentials or response tokens.
    const loginStatus = async (supplied: string) => admin.evaluate(async input => {
      const { apiBaseUrl } = await import(/* @vite-ignore */ String('/src/constants/config.ts'))
      const response = await fetch(apiBaseUrl + '/auth/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(input) })
      return response.status
    }, { username, password: supplied })
    expect(await loginStatus(changedPassword)).toBe(401)
    expect((await api(admin, 'Users.Update', { id }, { ...profile, branchId: 2, role: 'TRAINEE', status: 'ACTIVE' })).ok).toBe(true)
    expect(await loginStatus(password)).toBe(401)
    const final = await actors.loginGenerated(username, changedPassword, '/barista/dashboard')
    expect((await api(final, 'Auth.Me')).data.branchId).toBe(2)
    fs.writeFileSync('e2e-private/' + (process.env.E2E_OPERATIONS_PREFIX || 'operations') + '-auth-mutations-20261125.json', JSON.stringify({ result: 'PASS_ISOLATED', execution: 'actual UI login and HTTP/DB', userId: id, purpose: 'auth-only, no certification or business gate bypass', assertions: ['branch/role/password updates revoke old sessions', 'fresh login sees current role/branch', 'wrong-role direct mutation403', 'inactive login/access401', 'old password401, new password succeeds after explicit reactivation'] }, null, 2))
  } catch { throw new Error('Sanitized authentication mutation failure at ' + stage) }
  finally { await actors.close() }
})
