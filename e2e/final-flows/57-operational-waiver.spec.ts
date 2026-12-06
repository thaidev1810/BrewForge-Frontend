import { test, expect } from '@playwright/test'
import fs from 'node:fs'
import process from 'node:process'
import { Actors, api } from './harness.js'

test('OPERATIONS auditor waives a separate obligation with reason and closes through real UI', async ({ browser }, info) => {
  test.skip(process.env.E2E_USE_ISOLATED_HOST !== 'true', 'Dedicated operational test database only')
  test.setTimeout(90_000)
  const s = JSON.parse(fs.readFileSync(process.env.E2E_PRODUCT_LEDGER!, 'utf8'))
  const actors = new Actors(browser, String(info.project.use.baseURL), process.env.E2E_PRODUCT_OPERATIONS)
  try {
    const auditor = await actors.login('QUALITY_AUDITOR')
    const audit = await api(auditor, 'BranchAudits.Create', {}, { branchId: s.ids.branch, recipeVersionId: s.ids.version, comment: s.runId + ' synthetic separate waiver', retrainingRequired: true, employeeIds: [s.users[0].id], items: [{ criterion: 'Synthetic waiver exercise', expected: 'Expected', actual: 'Deviation', passed: false, critical: false }] }); expect(audit.ok).toBe(true)
    const id = Number(audit.data.correctiveActionId)
    expect((await api(auditor, 'CorrectiveActions.Start', { id })).ok).toBe(true)
    await auditor.goto('/quality-auditor/corrective-actions/' + id)
    await auditor.getByRole('tab', { name: 'Học lại', exact: true }).click()
    await auditor.getByRole('button', { name: 'Miễn học lại có lý do', exact: true }).click()
    const reason = 'Synthetic technical waiver exercise only; no real employee exemption'
    await auditor.locator('#reason').fill(reason)
    const exemption = auditor.waitForResponse(r => r.request().method() === 'POST' && new URL(r.url()).pathname.endsWith('/obligations/' + s.users[0].id + '/exempt'))
    await auditor.getByRole('dialog').locator('button[type=submit]').click(); expect((await exemption).status()).toBe(200)
    await auditor.getByRole('dialog').locator('footer').getByRole('button', { name: 'Đóng', exact: true }).click(); await auditor.reload()
    const read = await api(auditor, 'CorrectiveActions.Get', { id })
    const duty = (read.data.obligations as { status: string; exemptReason: string; exemptedBy: number }[])[0]
    expect(duty.status).toBe('EXEMPTED'); expect(duty.exemptReason).toBe(reason); expect(duty.exemptedBy).toBeGreaterThan(0)
    await auditor.getByRole('button', { name: 'Đóng khắc phục', exact: true }).click()
    await auditor.locator('#note').fill('Synthetic deviation corrected with separately recorded reasoned waiver')
    const closing = auditor.waitForResponse(r => r.request().method() === 'POST' && new URL(r.url()).pathname.endsWith('/corrective-actions/' + id + '/close'))
    await auditor.getByRole('dialog').locator('button[type=submit]').click(); expect((await closing).status()).toBe(200)
    await auditor.getByRole('dialog').locator('footer').getByRole('button', { name: 'Đóng', exact: true }).click(); await auditor.reload()
    expect((await api(auditor, 'CorrectiveActions.Get', { id })).data.status).toBe('CLOSED')
    fs.writeFileSync('e2e-private/' + (process.env.E2E_OPERATIONS_PREFIX || 'operations') + '-waiver-20261125.json', JSON.stringify({ actionId: id, auditId: audit.data.id, result: 'PASS_ISOLATED', execution: 'actual UI and HTTP with isolated PostgreSQL', assertions: ['reason and actor persist after F5', 'separate obligation EXEMPTED', 'separate action CLOSED without reusing a historical pass'] }, null, 2))
  } finally { await actors.close() }
})
