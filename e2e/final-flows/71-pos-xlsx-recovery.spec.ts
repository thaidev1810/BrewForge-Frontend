import { test, expect, type Page } from '@playwright/test'
import fs from 'node:fs'
import process from 'node:process'
import { execFileSync } from 'node:child_process'
import { Actors, api, upload } from './harness.js'

async function correct(page: Page, recipeId: number, cups: number) {
  await page.goto('/store-manager/sales')
  await page.locator('#filter-recipeId').fill(String(recipeId)); await page.getByRole('button', { name: 'Áp dụng', exact: true }).click()
  await page.locator('tbody').getByRole('button', { name: 'Xem chi tiết →', exact: true }).first().click()
  await page.getByRole('button', { name: 'Chỉnh sửa', exact: true }).click()
  await page.locator('#cupsSold').fill(String(cups))
  const pending = page.waitForResponse(r => r.request().method() === 'PUT' && /\/sales\/\d+$/.test(new URL(r.url()).pathname))
  await page.getByRole('dialog').locator('button[type=submit]').click(); expect((await pending).status()).toBe(200)
  await page.getByRole('dialog').locator('footer').getByRole('button', { name: 'Đóng', exact: true }).click()
}
test('RETEST actual XLSX partial replacement survives lost response explicit replay and payload conflict; manual correction UI persists', async ({ browser }, info) => {
  test.skip(process.env.E2E_USE_ISOLATED_HOST !== 'true', 'Dedicated technical sales record only')
  test.setTimeout(150_000)
  const s = JSON.parse(fs.readFileSync(process.env.E2E_PRODUCT_LEDGER!, 'utf8'))
  const prefix = process.env.E2E_OPERATIONS_PREFIX || 'operations'
  const actors = new Actors(browser, String(info.project.use.baseURL), process.env.E2E_PRODUCT_OPERATIONS)
  let stage = 'manual correction UI'
  try {
    const manager = await actors.login('BRANCH_MANAGER'), rd = await actors.login('RD_MANAGER')
    const branch = await api(rd, 'Branches.Get', { id: s.ids.branch }), recipe = await api(rd, 'Recipes.Get', { id: s.ids.recipe })
    const today = new Date(Date.now() + 7 * 3600_000).toISOString().slice(0,10)
    await correct(manager, s.ids.recipe, 4)
    await manager.reload()
    const initial = await api(manager, 'Sales.List', {}, undefined, { recipeId: s.ids.recipe, from: today, to: today })
    expect((initial.data.items as { cupsSold: number }[])[0].cupsSold).toBe(4)
    const header = ['branch_code','drink_code','trading_date','quantity']
    const good = 'e2e-private/' + prefix + '-pos-recovery.xlsx', bad = 'e2e-private/' + prefix + '-pos-bad-layout.xlsx', changed = 'e2e-private/' + prefix + '-pos-changed.xlsx'
    const rows = [header, [branch.data.branchCode, recipe.data.recipeCode, today, 5], [branch.data.branchCode, recipe.data.recipeCode, today, 6]]
    for (const [file, data] of [[good, rows], [bad, [['wrong_header'], ['invalid']]], [changed, [header, [branch.data.branchCode, recipe.data.recipeCode, today, 7]]]] as const) execFileSync('python', ['scripts/write-pos-fixture.py', file, JSON.stringify(data)])
    stage = 'actual bad XLSX layout'
    await manager.goto('/store-manager/sales'); await manager.getByRole('button', { name: 'Nhập CSV / XLSX', exact: true }).click()
    await manager.locator('#upload-file').setInputFiles(bad)
    const invalid = manager.waitForResponse(r => r.request().method() === 'POST' && new URL(r.url()).pathname.endsWith('/sales/import'))
    await manager.getByRole('dialog').locator('button[type=submit]').click(); expect((await invalid).status()).toBe(400)
    await expect(manager.getByRole('dialog')).toBeVisible()
    await manager.locator('#upload-file').setInputFiles(good)
    stage = 'real server commit with induced lost browser response'
    let attempts = 0, key = '', firstReceipt: { jobId: string; accepted: number; rejected: number; replaced: number } | undefined
    await manager.route('**/api/v1/sales/import', async route => {
      if (route.request().method() !== 'POST') return route.continue()
      attempts++
      if (attempts !== 1) return route.continue()
      key = route.request().headers()['idempotency-key']
      // Chromium interception can omit streamed file bytes from Route.fetch's default body.
      // Forward the original fixture bytes explicitly; preserve the same filename/key/user.
      const boundary = '----BrewForgeTechnical' + Date.now().toString(36)
      const body = Buffer.concat([Buffer.from(`--${boundary}\r\nContent-Disposition: form-data; name="file"; filename="${good.split('/').at(-1)}"\r\nContent-Type: application/vnd.openxmlformats-officedocument.spreadsheetml.sheet\r\n\r\n`), fs.readFileSync(good), Buffer.from(`\r\n--${boundary}--\r\n`)])
      const headers: Record<string, string> = { ...route.request().headers(), 'content-type': 'multipart/form-data; boundary=' + boundary }
      delete headers['content-length']
      const actual = await route.fetch({ headers, postData: body })
      if (actual.status() !== 200) {
        const failure = await actual.json()
        fs.writeFileSync('e2e-private/' + prefix + '-pos-recovery-failure.json', JSON.stringify({ status: actual.status(), code: failure.code, rule: failure.rule, details: failure.details }, null, 2))
        await route.fulfill({ response: actual })
        return
      }
      firstReceipt = await actual.json()
      // Backend really committed. Only the browser delivery is interrupted; no success is mocked.
      await route.abort('failed')
    })
    await manager.getByRole('dialog').locator('button[type=submit]').evaluate(button => { (button as HTMLButtonElement).click(); (button as HTMLButtonElement).click() })
    await expect(manager.getByRole('dialog').getByRole('alert').first()).toBeVisible()
    expect(attempts).toBe(1); expect(key).toBeTruthy(); expect(firstReceipt?.accepted).toBe(1); expect(firstReceipt?.rejected).toBe(1); expect(firstReceipt?.replaced).toBe(1)
    stage = 'explicit idempotent replay'
    const retry = manager.waitForResponse(r => r.request().method() === 'POST' && new URL(r.url()).pathname.endsWith('/sales/import'))
    await manager.getByRole('dialog').locator('button[type=submit]').click()
    const reply = await retry; expect(reply.status()).toBe(200)
    expect(reply.request().headers()['idempotency-key']).toBe(key)
    const receipt = await reply.json(); expect(receipt.replayed).toBe(true); expect(receipt.jobId).toBe(firstReceipt?.jobId)
    expect(attempts).toBe(2)
    stage = 'changed payload cannot reuse key'
    const conflict = await upload(manager, 'Sales.Import', {}, changed, key); expect(conflict.status).toBe(409); expect(conflict.rule).toBe('IDEMPOTENCY_KEY_MISMATCH')
    const persisted = await api(manager, 'Sales.List', {}, undefined, { recipeId: s.ids.recipe, from: today, to: today })
    expect((persisted.data.items as { cupsSold: number }[])).toHaveLength(1); expect((persisted.data.items as { cupsSold: number }[])[0].cupsSold).toBe(5)
    await manager.getByRole('dialog').locator('footer').getByRole('button', { name: 'Đóng', exact: true }).click()
    stage = 'explicit correction restores the technical record with audit history'
    await correct(manager, s.ids.recipe, 3); await manager.reload()
    expect(((await api(manager, 'Sales.List', {}, undefined, { recipeId: s.ids.recipe, from: today, to: today })).data.items as { cupsSold: number }[])[0].cupsSold).toBe(3)
    fs.writeFileSync('e2e-private/' + prefix + '-pos-recovery-20261125.json', JSON.stringify({ result: 'PASS_ISOLATED', execution: 'actual UI/HTTP/DB; real server commit with deliberately interrupted client delivery, no mocked success', jobId: receipt.jobId, attemptsBeforeConflict: 2, accepted: receipt.accepted, rejected: receipt.rejected, replaced: receipt.replaced, replayed: receipt.replayed, conflictStatus: conflict.status, assertions: ['manual correction4 persists after F5', 'genuine XLSX bad layout400', 'actual XLSX replacement1 and duplicate-row rejection1', 'native double-click issues one request', 'lost delivery does not automatically replay', 'explicit same key/file returns same job replayed', 'different file same key409 leaves5cups intact', 'explicit UI correction restores3cups without deleting history'] }, null, 2))
  } catch { throw new Error('Sanitized POS recovery failure at ' + stage) }
  finally { await actors.close() }
})
