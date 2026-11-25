import { test } from '@playwright/test'
import fs from 'node:fs'
import { loginAsRole } from '../helpers/auth.js'
import { roles } from '../helpers/environment.js'

test('MERGE live authentication preflight reports only sanitized outcomes', async ({ browser }) => {
  test.setTimeout(240_000)
  const outcomes = []
  for (const role of roles) {
    const context = await browser.newContext()
    const page = await context.newPage()
    const result = await loginAsRole(page, role)
    outcomes.push({ role, result })
    console.log(JSON.stringify({ role, result }))
    await context.close()
  }
  fs.mkdirSync('e2e-private', { recursive: true })
  fs.writeFileSync('e2e-private/merge-auth-preflight-20261125.json', JSON.stringify(outcomes, null, 2))
})
