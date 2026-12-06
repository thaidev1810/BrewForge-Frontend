import { readFileSync } from 'node:fs'
import { test, expect } from '@playwright/test'
import { login } from './inventory54.helpers.js'

const users: Record<string, string> = { ADMIN: 'admin', RD_SPECIALIST: 'rdspec', RD_MANAGER: 'rdmanager', TRAINING_MANAGER: 'trainingmgr', TRAINER: 'trainer', BRANCH_MANAGER: 'branchmgr', TRAINEE: 'trainee', QUALITY_AUDITOR: 'auditor' }
const matrix = readFileSync('../docs/business-acceptance/coverage-matrix.md', 'utf8')
const rows = [...matrix.matchAll(/^\| (UI-\d+) \| ([A-Z_]+) \| ([^|]+) \| ([^|]+) \| ([^|]+) \|/gm)].map(m => ({ id: m[1], role: m[2], title: m[3].trim(), route: m[4].trim(), operation: m[5].trim() }))
const schema = readFileSync('src/services/backend/schema.ts', 'utf8')
const start = schema.indexOf('export const endpoints = ') + 'export const endpoints = '.length
const endpoints = JSON.parse(schema.slice(start, schema.indexOf(' as const', start))) as Record<string, { method: string; path: string }>
if (rows.length !== 92) throw new Error(`Expected 92 menu inventory rows, found ${rows.length}`)

for (const row of rows) {
  test(`${row.id} ${row.role} ${row.route} read`, async ({ browser }) => {
    const endpoint = endpoints[row.operation]
    expect(endpoint?.method).toBe('GET')
    const context = await browser.newContext(), page = await context.newPage()
    await login(page, users[row.role])
    const request = page.waitForResponse(r => new URL(r.url()).pathname === endpoint.path && r.request().method() === 'GET')
    await page.goto(row.route)
    expect((await request).status()).toBe(200)
    await expect(page.locator('main h1').first()).toBeVisible()
    await context.close()
  })
}
