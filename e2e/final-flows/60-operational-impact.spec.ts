import { test, expect } from '@playwright/test'
import fs from 'node:fs'
import process from 'node:process'
import { Actors, api } from './harness.js'

// Run last: committing the owned graph deliberately makes its course/certificate stale.
test('OPERATIONS impact commit UI persists actual course and certificate transitions without deleting learning history', async ({ browser }, info) => {
  test.skip(process.env.E2E_USE_ISOLATED_HOST !== 'true', 'Dedicated operational test database only')
  test.setTimeout(90_000)
  const s = JSON.parse(fs.readFileSync(process.env.E2E_PRODUCT_LEDGER!, 'utf8'))
  const actors = new Actors(browser, String(info.project.use.baseURL), process.env.E2E_PRODUCT_OPERATIONS)
  try {
    const rd = await actors.login('RD_MANAGER'), trainer = await actors.login('TRAINER')
    const file = 'e2e-private/' + (process.env.E2E_OPERATIONS_PREFIX || 'operations') + '-impact-20261125.json'
    const saved = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : null
    if (!saved) expect((await api(trainer, 'Courses.Get', { id: s.ids.course })).data.state).toBe('PUBLISHED')
    const preview = saved ? await api(rd, 'ImpactAnalysis.Get', { runId: saved.runId }) : await api(rd, 'ImpactAnalysis.Analyze', {}, { entityType: 'Ingredient', entityId: s.ids.ingredient })
    expect(preview.ok).toBe(true)
    expect((preview.data.affected as { courses: { id: number }[] }).courses.map(c => c.id)).toEqual([s.ids.course])
    const runId = String(preview.data.runId)
    fs.writeFileSync('e2e-private/' + (process.env.E2E_OPERATIONS_PREFIX || 'operations') + '-impact-20261125.json', JSON.stringify({ runId, ingredientId: s.ids.ingredient, courseId: s.ids.course, certificateId: s.ids.certificate, result: 'IN_PROGRESS' }, null, 2))
    await rd.goto('/rd-manager/impact/' + runId)
    if (preview.data.committed !== true) {
    await rd.getByRole('button', { name: 'Áp dụng ảnh hưởng', exact: true }).click()
    const pending = rd.waitForResponse(r => r.request().method() === 'POST' && new URL(r.url()).pathname.endsWith('/impact-analysis/' + runId + '/commit'))
    await rd.getByRole('dialog').locator('button[type=submit]').click(); expect((await pending).status()).toBe(200)
    await rd.getByRole('dialog').locator('footer').getByRole('button', { name: 'Đóng', exact: true }).click()
    }
    await rd.reload()
    expect((await api(rd, 'ImpactAnalysis.Get', { runId })).data.committed).toBe(true)
    expect((await api(trainer, 'Courses.Get', { id: s.ids.course })).data.state).toBe('OUT_OF_DATE')
    const certificate = await api(trainer, 'Certificates.Get', { id: s.ids.certificate }); expect(certificate.ok).toBe(true); expect(certificate.data.status).toBe('NEEDS_RECERT')
    expect((await api(trainer, 'Enrollments.Get', { id: s.ids.enrollment0 })).data.state).toBe('PASSED')
    expect((await api(rd, 'ImpactAnalysis.Commit', { runId })).status).toBe(409)
    await expect(rd.getByRole('button', { name: 'Áp dụng ảnh hưởng', exact: true })).toHaveCount(0)
    fs.writeFileSync('e2e-private/' + (process.env.E2E_OPERATIONS_PREFIX || 'operations') + '-impact-20261125.json', JSON.stringify({ runId, ingredientId: s.ids.ingredient, courseId: s.ids.course, certificateId: s.ids.certificate, result: 'PASS_ISOLATED', execution: 'actual UI and HTTP with isolated PostgreSQL', assertions: ['preview owns exactly the dedicated course', 'commit and F5 persisted committed header, OUT_OF_DATE course and NEEDS_RECERT certificate', 'historical PASSED enrollment retained', 'repeat commit rejected and UI cannot apply again'], remaining: ['use a fresh graph for future learning tests; this graph was deliberately marked stale'] }, null, 2))
  } finally { await actors.close() }
})
