import { test, expect } from '@playwright/test'
import fs from 'node:fs'
import process from 'node:process'
import { Actors, api } from './harness.js'

test('RETEST empty impact preview and successful commit UI persist without affecting the certified pilot graph', async ({ browser }, info) => {
  test.skip(process.env.E2E_USE_ISOLATED_HOST !== 'true', 'Dedicated unused ingredient in the isolated DB')
  test.setTimeout(90_000)
  const s = JSON.parse(fs.readFileSync(process.env.E2E_PRODUCT_LEDGER!, 'utf8'))
  const actors = new Actors(browser, String(info.project.use.baseURL), process.env.E2E_PRODUCT_OPERATIONS)
  try {
    const admin = await actors.login('ADMIN'), rd = await actors.login('RD_MANAGER'), trainer = await actors.login('TRAINER')
    const suffix = Date.now().toString(36).toUpperCase()
    const ingredient = await api(admin, 'Ingredients.Create', {}, { ingredientCode: 'EI' + suffix, name: 'Synthetic unused impact ' + suffix, unit: 'g', shelfLifeHours: 1 }); expect(ingredient.ok).toBe(true)
    await rd.goto('/rd-manager/impact'); await rd.getByRole('button', { name: 'Phân tích thay đổi', exact: true }).click()
    const type = rd.locator('#entityType')
    if (await type.evaluate(el => el.tagName) === 'SELECT') await type.selectOption('Ingredient'); else await type.fill('Ingredient')
    await rd.locator('[data-field="entityId"] select').selectOption(String(ingredient.data.id))
    const previewing = rd.waitForResponse(r => r.request().method() === 'POST' && new URL(r.url()).pathname.endsWith('/impact-analysis'))
    await rd.getByRole('dialog').locator('button[type=submit]').click()
    const previewResponse = await previewing; expect(previewResponse.status()).toBe(200); const preview = await previewResponse.json()
    expect(preview.affected.courses).toEqual([]); expect(preview.committed).toBe(false)
    await rd.getByRole('dialog').locator('footer').getByRole('button', { name: 'Đóng', exact: true }).click()
    await rd.goto('/rd-manager/impact/' + preview.runId)
    await expect(rd.getByText('Kết quả chưa có khóa học, chứng chỉ hoặc chi nhánh bị ảnh hưởng.', { exact: false })).toBeVisible()
    await rd.getByRole('button', { name: 'Áp dụng ảnh hưởng', exact: true }).click()
    const committing = rd.waitForResponse(r => r.request().method() === 'POST' && new URL(r.url()).pathname.endsWith('/impact-analysis/' + preview.runId + '/commit'))
    await rd.getByRole('dialog').locator('button[type=submit]').click(); expect((await committing).status()).toBe(200)
    await rd.getByRole('dialog').locator('footer').getByRole('button', { name: 'Đóng', exact: true }).click(); await rd.reload()
    expect((await api(rd, 'ImpactAnalysis.Get', { runId: preview.runId })).data.committed).toBe(true)
    await expect(rd.getByRole('button', { name: 'Áp dụng ảnh hưởng', exact: true })).toHaveCount(0)
    expect((await api(rd, 'ImpactAnalysis.Commit', { runId: preview.runId })).status).toBe(409)
    expect((await api(trainer, 'Courses.Get', { id: s.ids.course })).data.state).toBe('PUBLISHED')
    expect((await api(trainer, 'Certificates.Get', { id: s.ids.certificate })).data.status).toBe('VALID')
    fs.writeFileSync('e2e-private/' + (process.env.E2E_OPERATIONS_PREFIX || 'operations') + '-empty-impact-20261125.json', JSON.stringify({ result: 'PASS_ISOLATED', execution: 'actual analyze and successful commit through UI/HTTP/DB', runId: preview.runId, ingredientId: ingredient.data.id, expected: 'empty graph; committed header only, no course/certificate transitions', assertions: ['UI analyze created actual empty preview', 'UI commit200 survives F5', 'repeat409 and apply button absent', 'unrelated certified pilot graph unchanged'], legacy: false }, null, 2))
  } finally { await actors.close() }
})
