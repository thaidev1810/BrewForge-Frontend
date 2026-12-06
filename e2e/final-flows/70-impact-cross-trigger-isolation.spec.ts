import { test, expect } from '@playwright/test'
import fs from 'node:fs'
import process from 'node:process'
import { Actors, api } from './harness.js'
import { ownProduct, safeWrites } from './followup-owned.js'

test('RETEST dedicated impact graph cross-trigger race commits once and preserves unrelated pilot course certificate', async ({ browser }, info) => {
  test.skip(process.env.E2E_USE_ISOLATED_HOST !== 'true', 'Dedicated isolated graph only')
  test.setTimeout(150_000)
  const main = JSON.parse(fs.readFileSync(process.env.E2E_PRODUCT_LEDGER!, 'utf8'))
  const file = 'e2e-private/' + (process.env.E2E_OPERATIONS_PREFIX || 'operations') + '-impact-cross-trigger-20261125.json'
  const state = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : { runId: 'RETEST_IMPACT_' + Date.now().toString(36), ids: {} }
  const save = () => fs.writeFileSync(file, JSON.stringify(state, null, 2))
  const actors = new Actors(browser, String(info.project.use.baseURL), process.env.E2E_PRODUCT_OPERATIONS)
  try {
    const admin = await actors.login('ADMIN'), specialist = await actors.login('RD_SPECIALIST'), rd = await actors.login('RD_MANAGER'), competitor = await actors.login('RD_MANAGER'), trainer = await actors.login('TRAINER')
    await safeWrites(rd)
    const graph = await ownProduct(admin, specialist, rd, trainer, state.ids, 'IM', state.runId, save)
    expect((await api(trainer, 'Courses.Get', { id: main.ids.course })).data.state).toBe('PUBLISHED')
    expect((await api(trainer, 'Certificates.Get', { id: main.ids.certificate })).data.status).toBe('VALID')
    const first = await api(rd, 'ImpactAnalysis.Analyze', {}, { entityType: 'Ingredient', entityId: graph.ingredientId })
    const second = await api(competitor, 'ImpactAnalysis.Analyze', {}, { entityType: 'RecipeVersion', entityId: graph.versionId })
    expect(first.ok && second.ok).toBe(true)
    for (const preview of [first,second]) expect((preview.data.affected as { courses: { id: number }[] }).courses.map(c => c.id)).toEqual([graph.courseId])
    const firstId = String(first.data.runId), secondId = String(second.data.runId)
    Object.assign(state, { graph, firstId, secondId }); save()
    await rd.goto('/rd-manager/impact/' + firstId)
    await rd.getByRole('button', { name: 'Áp dụng ảnh hưởng', exact: true }).click()
    const response = rd.waitForResponse(r => r.request().method() === 'POST' && new URL(r.url()).pathname.endsWith('/impact-analysis/' + firstId + '/commit'))
    const [competing] = await Promise.all([
      api(competitor, 'ImpactAnalysis.Commit', { runId: secondId }),
      rd.getByRole('dialog').locator('button[type=submit]').click(),
    ])
    const ui = await response
    expect([ui.status(), competing.status].sort()).toEqual([200,409])
    const snapshots = await Promise.all([api(rd, 'ImpactAnalysis.Get', { runId: firstId }), api(competitor, 'ImpactAnalysis.Get', { runId: secondId })])
    expect(snapshots.filter(row => row.data.committed === true)).toHaveLength(1)
    expect((await api(trainer, 'Courses.Get', { id: graph.courseId })).data.state).toBe('OUT_OF_DATE')
    expect((await api(trainer, 'Courses.Get', { id: main.ids.course })).data.state).toBe('PUBLISHED')
    expect((await api(trainer, 'Certificates.Get', { id: main.ids.certificate })).data.status).toBe('VALID')
    expect((await api(trainer, 'Enrollments.Get', { id: main.ids.enrollment0 })).data.state).toBe('PASSED')
    const committedId = snapshots[0].data.committed === true ? firstId : secondId
    expect((await api(rd, 'ImpactAnalysis.Commit', { runId: committedId })).status).toBe(409)
    Object.assign(state, { result: 'PASS_ISOLATED', execution: 'actual UI commit raced with independent HTTP commit on isolated PostgreSQL', uiStatus: ui.status(), otherStatus: competing.status, assertions: ['Ingredient and RecipeVersion previews overlap exactly one dedicated course', 'one committed header and one stale409', 'dedicated course OUT_OF_DATE', 'unrelated pilot course remains PUBLISHED and certificate VALID', 'historical PASSED enrollment retained', 'repeat committed run409'], preservedPilotCourseId: main.ids.course, preservedCertificateId: main.ids.certificate }); save()
  } finally { await actors.close() }
})
