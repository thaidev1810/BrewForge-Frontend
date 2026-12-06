import { test, expect } from '@playwright/test'
import process from 'node:process'
import fs from 'node:fs'
import { Actors } from './harness.js'

test('RETEST fake PNG header and truncated PNG are rejected by actual API', async ({ browser }, info) => {
  test.skip(process.env.E2E_USE_ISOLATED_HOST !== 'true', 'Verified isolated operational host only')
  const actors = new Actors(browser, String(info.project.use.baseURL), 'e2e-private/retest-20261125-operations.json')
  try {
    const auditor = await actors.login('QUALITY_AUDITOR')
    for (const bytes of [[137,80,78,71,13,10,26,10,0,0,0,13], [137,80,78,71,13,10,26,10,0,0,0,13,73,72,68,82,0,0,0,1]]) {
      const result = await auditor.evaluate(async payload => {
        const { executeOperation } = await import(/* @vite-ignore */ String('/src/services/backend/operations.ts'))
        const { normalizeApiError } = await import(/* @vite-ignore */ String('/src/services/apiError.ts'))
        const form = new FormData(); form.append('file', new File([new Uint8Array(payload)], 'synthetic-invalid.png', { type: 'image/png' }))
        try { await executeOperation('BranchAudits.UploadEvidence', { body: form }); return { status: 201 } }
        catch (error) { return { status: normalizeApiError(error).status } }
      }, bytes)
      expect(result.status).toBe(400)
    }
  } finally { await actors.close() }
})

test('RETEST actual decode refusal keeps audit draft and explains recovery in Vietnamese', async ({ browser }, info) => {
  test.skip(process.env.E2E_USE_ISOLATED_HOST !== 'true', 'Verified isolated operational host only')
  const actors = new Actors(browser, String(info.project.use.baseURL), 'e2e-private/retest-20261125-operations.json')
  try {
    const page = await actors.login('QUALITY_AUDITOR')
    await page.goto('/quality-auditor/branch-audits'); await page.getByRole('button', { name: 'Thêm mới', exact: true }).click()
    await page.getByRole('button', { name: 'Thêm checklist', exact: true }).click()
    await page.locator('[data-field="items[0].criterion"] input').fill('RETEST preserve rejected-image draft')
    await page.getByLabel('Chọn ảnh minh chứng', { exact: true }).setInputFiles({ name: 'incomplete.png', mimeType: 'image/png', buffer: Buffer.from([137,80,78,71,13,10,26,10,0,0,0,13]) })
    const pending = page.waitForResponse(r => r.request().method() === 'POST' && new URL(r.url()).pathname.endsWith('/branch-audits/evidence'))
    await page.getByRole('button', { name: 'Tải ảnh & gắn minh chứng', exact: true }).click(); expect((await pending).status()).toBe(400)
    await expect(page.getByRole('alert')).toContainText('Ảnh bị thiếu dữ liệu hoặc không đọc được. Chọn một ảnh hợp lệ.')
    await expect(page.locator('[data-field="items[0].criterion"] input')).toHaveValue('RETEST preserve rejected-image draft')
    await expect(page.getByLabel('Đường dẫn ảnh minh chứng', { exact: true })).toHaveValue('')
    await expect(page.getByLabel('Chọn ảnh minh chứng', { exact: true })).toBeEnabled()
    fs.writeFileSync('e2e-private/retest-20261125-media-error-ui.json', JSON.stringify({ result: 'PASS_ISOLATED', execution: 'actual UI, HTTP and decoder refusal', status: 400, attached: false, assertions: ['server rejects header-only image', 'Vietnamese issue explains choosing a valid image', 'draft remains and file picker can recover'], lifecycle: 'negative upload only; no claim of completed audit' }, null, 2))
  } finally { await actors.close() }
})
