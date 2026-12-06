import { test, expect } from '@playwright/test'
import fs from 'node:fs'
import process from 'node:process'
import { Actors, api } from './harness.js'

test('OPERATIONS eight actual roles authenticate and keep server identity after F5', async ({ browser }, info) => {
  test.skip(process.env.E2E_USE_ISOLATED_HOST !== 'true', 'Dedicated operational test database only')
  test.setTimeout(150_000)
  const actors = new Actors(browser, String(info.project.use.baseURL), process.env.E2E_PRODUCT_OPERATIONS)
  const roles = ['ADMIN','RD_SPECIALIST','RD_MANAGER','TRAINER','TRAINEE','BRANCH_MANAGER','QUALITY_AUDITOR','TRAINING_MANAGER'] as const
  try {
    for (const role of roles) {
      const page = await actors.login(role)
      const before = await api(page, 'Auth.Me'); expect(before.ok).toBe(true); expect(before.data.role).toBe(role)
      await page.reload(); await expect(page.locator('.workspace-header')).toBeVisible()
      const after = await api(page, 'Auth.Me'); expect(after.ok).toBe(true); expect(after.data.id).toBe(before.data.id); expect(after.data.role).toBe(role)
      if (role === 'TRAINEE') expect((await api(page, 'Users.List')).status).toBe(403)
    }
    fs.writeFileSync('e2e-private/' + (process.env.E2E_OPERATIONS_PREFIX || 'operations') + '-auth-20261125.json', JSON.stringify({ result: 'PASS_ISOLATED', execution: 'actual UI login, HTTP and isolated PostgreSQL', roles, assertions: ['server role checked after actual login', 'F5 retains same server identity', 'trainee cannot read administrator user directory'] }, null, 2))
  } finally { await actors.close() }
})
