import { test, expect } from '@playwright/test'
import fs from 'node:fs'
import process from 'node:process'
import { Actors, api } from './harness.js'

test('OPERATIONS real audit image attachment and new retraining obligation preserve historical certificate', async ({ browser }, info) => {
  test.skip(process.env.E2E_USE_ISOLATED_HOST !== 'true', 'Dedicated operational test database only')
  test.setTimeout(180_000)
  const s = JSON.parse(fs.readFileSync(process.env.E2E_PRODUCT_LEDGER!, 'utf8'))
  const actors = new Actors(browser, String(info.project.use.baseURL), process.env.E2E_PRODUCT_OPERATIONS)
  let stage = 'prior certificate'
  try {
    expect(s.ids.certificate).toBeGreaterThan(0)
    const auditor = await actors.login('QUALITY_AUDITOR'), admin = await actors.login('ADMIN')
    const prior = await api(auditor, 'Certificates.Get', { id: s.ids.certificate }); expect(prior.ok).toBe(true)
    stage = 'audit UI draft'
    await auditor.goto('/quality-auditor/branch-audits')
    await auditor.getByRole('button', { name: 'Thêm mới', exact: true }).click()
    await auditor.getByRole('dialog').getByRole('combobox', { name: 'Chi nhánh', exact: true }).selectOption(String(s.ids.branch))
    await auditor.getByLabel('Chọn công thức để xem phiên bản', { exact: true }).selectOption(String(s.ids.recipe))
    await auditor.getByRole('dialog').getByRole('combobox', { name: 'Phiên bản SOP', exact: true }).selectOption(String(s.ids.version))
    await auditor.getByRole('button', { name: 'Thêm checklist', exact: true }).click()
    const criterion = s.runId + ' synthetic observation'
    await auditor.locator('[data-field="items[0].criterion"] input').fill(criterion)
    await auditor.locator('[data-field="items[0].expected"] input').fill('Synthetic expected result')
    await auditor.locator('[data-field="items[0].actual"] input').fill('Synthetic observed deviation')
    await auditor.locator('[id="items[0].passed"]').selectOption('false')
    await auditor.locator('[id="items[0].critical"]').selectOption('false')
    await auditor.locator('#retrainingRequired').selectOption('false')
    stage = 'real image upload and attach'
    await auditor.getByLabel('Chọn ảnh minh chứng', { exact: true }).setInputFiles('../backend/tests/BrewForge.Api.Tests/Fixtures/synthetic-audit.png')
    const uploading = auditor.waitForResponse(r => r.request().method() === 'POST' && new URL(r.url()).pathname.endsWith('/branch-audits/evidence'))
    await auditor.getByRole('button', { name: 'Tải ảnh & gắn minh chứng', exact: true }).click()
    const image = await uploading; expect(image.status()).toBe(201)
    const attachment = await image.json()
    await expect(auditor.getByLabel('Đường dẫn ảnh minh chứng', { exact: true })).toHaveValue(attachment.url)
    const saving = auditor.waitForResponse(r => r.request().method() === 'POST' && new URL(r.url()).pathname.endsWith('/branch-audits'))
    await auditor.getByRole('dialog').locator('button[type=submit]').click()
    const response = await saving; expect(response.status()).toBe(201); const audit = await response.json()
    expect(audit.result).toBe('FAILED')
    stage = 'F5 image decoding'
    await auditor.goto('/quality-auditor/branch-audits/' + audit.id); await auditor.reload()
    await auditor.getByRole('tab', { name: 'Ảnh minh chứng', exact: true }).click()
    await auditor.locator('.evidence-gallery summary').filter({ hasText: criterion }).click()
    await auditor.getByRole('button', { name: 'Xem ảnh minh chứng', exact: true }).click()
    await expect.poll(() => auditor.locator('.evidence-gallery img').evaluateAll(images => images.every(img => (img as HTMLImageElement).complete && (img as HTMLImageElement).naturalWidth > 0) && images.length > 0)).toBe(true)
    const read = await api(auditor, 'BranchAudits.Get', { id: audit.id }); expect((read.data.items as { evidenceUrl: string }[])[0].evidenceUrl).toBe(attachment.url)
    stage = 'new obligation versus historical pass'
    const made = await api(auditor, 'BranchAudits.Create', {}, { branchId: s.ids.branch, recipeVersionId: s.ids.version, comment: s.runId + ' synthetic retraining', retrainingRequired: true, employeeIds: [s.users[0].id], items: [{ criterion: 'Synthetic optional-image case', expected: 'Expected', actual: 'Deviation', passed: false, critical: false }] })
    expect(made.ok).toBe(true); const actionId = Number(made.data.correctiveActionId)
    expect((await api(auditor, 'CorrectiveActions.Close', { id: actionId }, { note: 'Synthetic premature close check' })).status).toBe(409)
    expect((await api(auditor, 'CorrectiveActions.Start', { id: actionId })).ok).toBe(true)
    expect((await api(auditor, 'CorrectiveActions.AssignRetraining', { id: actionId }, { courseId: s.ids.course, deadline: null })).ok).toBe(true)
    expect((await api(auditor, 'CorrectiveActions.Close', { id: actionId }, { note: 'Synthetic premature close check' })).status).toBe(409)
    expect((await api(auditor, 'CorrectiveActions.ExemptObligation', { id: actionId, employeeId: s.users[0].id }, { reason: '' })).status).toBe(400)
    expect((await api(admin, 'CorrectiveActions.ExemptObligation', { id: actionId, employeeId: s.users[0].id }, { reason: 'Synthetic denied role' })).status).toBe(403)
    const history = await api(auditor, 'Certificates.Get', { id: s.ids.certificate }); expect(history.ok).toBe(true); expect(history.data.id).toBe(prior.data.id)
    fs.writeFileSync('e2e-private/' + (process.env.E2E_OPERATIONS_PREFIX || 'operations') + '-quality-20261125.json', JSON.stringify({ auditId: audit.id, attachment: attachment.url, actionId, priorCertificateId: s.ids.certificate, result: 'PASS_ISOLATED', execution: 'actual UI and HTTP with isolated PostgreSQL', assertions: ['real PNG uploaded, attached, saved, refetched and decoded after F5', 'optional evidence omitted on separate audit', 'historical pass cannot close new obligation before or after assignment', 'empty waiver rejected', 'historical certificate retained'], remaining: ['new retraining completion and waiver UI'] }, null, 2))
  } catch { throw new Error('Sanitized operational quality failure at ' + stage) }
  finally { await actors.close() }
})
