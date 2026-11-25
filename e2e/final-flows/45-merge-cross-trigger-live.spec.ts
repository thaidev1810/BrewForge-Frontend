import { test, expect } from '@playwright/test'
import fs from 'node:fs'
import process from 'node:process'
import { Actors, api } from './harness.js'
import { ownProduct, safeWrites } from './followup-owned.js'

const file = 'e2e-private/merge-cross-trigger-20261125.json'
type State = { runId: string; ids: Record<string, number>; cases: Record<string, unknown>; observations: Record<string, unknown> }
const load = (): State => fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : { runId: 'MERGE_CROSS_20261125_' + Date.now().toString(36), ids: {}, cases: {}, observations: {} }
const save = (s: State) => fs.writeFileSync(file, JSON.stringify(s, null, 2))

test('MERGE 20261125 cross-trigger sequential and bounded concurrent commits with audit readback', async ({ browser }, info) => {
  test.skip(process.env.E2E_ALLOW_BUSINESS_WRITES !== 'true', 'Fresh owned graphs only')
  test.setTimeout(180_000)
  const s = load(), actors = new Actors(browser, String(info.project.use.baseURL), 'e2e-private/merge-cross-trigger-20261125-operations.json')
  let stage = 'owned graph setup', failure = false
  try {
    const system = await (await fetch('http://localhost:5113/api/v1/system/info')).json()
    expect(system.commit).toBe('cfcd67f708ebd856237609506624d5de21ac2830'); expect(system.ready).toBe(true)
    const admin = await actors.login('ADMIN'), specialist = await actors.login('RD_SPECIALIST'), rd = await actors.login('RD_MANAGER'), trainer = await actors.login('TRAINER')
    await safeWrites(rd)
    if (s.cases.I01 && s.cases['I02-1'] && s.cases['I02-2']) {
      // Read the original failure on resume. Do not replace flagged graphs or
      // weaken the invariant to turn a known race into an apparent pass.
      for (let round = 1; round <= 2; round++) {
        const recorded = s.cases['I02-' + round] as { courseId: number; runIds: string[] }
        const audit = await api(admin, 'AuditLog.List', {}, undefined, { entityType: 'Course', entityId: recorded.courseId, action: 'MARK_OUT_OF_DATE', size: 100 })
        const headers = await Promise.all(recorded.runIds.map(runId => api(rd, 'ImpactAnalysis.Get', { runId })))
        if (Number(audit.data.total) !== 1 || headers.filter(h => h.data.committed === true).length !== 1) failure = true
      }
      expect(failure, 'Cross-trigger commits must not apply the same transition twice').toBe(false)
      return
    }
    for (let round = 0; round < 3; round++) {
      const prefix = round === 0 ? 'P01' : 'RACE' + round
      stage = 'graph ' + prefix
      const graph = await ownProduct(admin, specialist, rd, trainer, s.ids, prefix, s.runId, () => save(s))
      const triggers = [{ entityType: 'Ingredient', entityId: graph.ingredientId }, { entityType: 'RecipeVersion', entityId: graph.versionId }]
      const previews = await Promise.all(triggers.map(body => api(rd, 'ImpactAnalysis.Analyze', {}, body)))
      for (const p of previews) { expect(p.ok).toBe(true); expect((p.data.affected as { courses: { id: number }[] }).courses.map(c => c.id)).toEqual([graph.courseId]) }
      const runIds = previews.map(p => String(p.data.runId))
      s.observations['racePreview' + round] = { triggers, runIds, courseId: graph.courseId }; save(s)
      stage = 'commit ' + round
      const results = round === 0
        ? [await api(rd, 'ImpactAnalysis.Commit', { runId: runIds[0] }), await api(rd, 'ImpactAnalysis.Commit', { runId: runIds[1] })]
        : await rd.evaluate(async ids => {
          const { executeOperation } = await import(/* @vite-ignore */ String('/src/services/backend/operations.ts'))
          const { normalizeApiError } = await import(/* @vite-ignore */ String('/src/services/apiError.ts'))
          let release!: () => void
          const barrier = new Promise<void>(resolve => { release = resolve })
          const pending = ids.map(async runId => { await barrier; try { await executeOperation('ImpactAnalysis.Commit', { params: { runId } }); return { ok: true, status: 200, rule: '' } } catch (e) { const err = normalizeApiError(e); return { ok: false, status: err.status ?? 0, rule: err.rule ?? err.code ?? '' } } })
          release(); return await Promise.all(pending)
        }, runIds)
      const final = await api(trainer, 'Courses.Get', { id: graph.courseId }); expect(final.data.state).toBe('OUT_OF_DATE')
      const headers = await Promise.all(runIds.map(runId => api(rd, 'ImpactAnalysis.Get', { runId })))
      const audit = await api(admin, 'AuditLog.List', {}, undefined, { entityType: 'Course', entityId: graph.courseId, action: 'MARK_OUT_OF_DATE', size: 100 }); expect(audit.ok).toBe(true)
      const success = results.filter(r => r.ok).length, stale = results.filter(r => r.status === 409 && r.rule === 'IMPACT_STALE').length
      const invariant = success === 1 && stale === 1 && headers.filter(h => h.data.committed === true).length === 1 && Number(audit.data.total) === 1
      const key = round === 0 ? 'I01' : 'I02-' + round
      s.cases[key] = { status: invariant ? 'PASS_LIVE_API' : 'FAIL_BE', triggers, runIds, courseId: graph.courseId, responses: results.map(r => ({ ok: r.ok, status: r.status, rule: r.rule })), committed: headers.map(h => h.data.committed), finalCourseState: final.data.state, markOutOfDateAuditCount: audit.data.total, expected: 'One actual transition/audit; overtaken overlapping preview is stale; failed run stays uncommitted' }; save(s)
      if (!invariant) failure = true
      for (let i = 0; i < results.length; i++) if (results[i].ok) {
        const again = await api(rd, 'ImpactAnalysis.Commit', { runId: runIds[i] }); expect(again.rule).toBe('IMPACT_ALREADY_COMMITTED')
      }
      const auditAfterRetry = await api(admin, 'AuditLog.List', {}, undefined, { entityType: 'Course', entityId: graph.courseId, action: 'MARK_OUT_OF_DATE', size: 100 })
      expect(auditAfterRetry.data.total).toBe(audit.data.total)
      s.cases['I03-' + round] = { status: 'PASS_LIVE_API', actual: 'Repeat successful run409 IMPACT_ALREADY_COMMITTED; course audit count unchanged' }; save(s)
    }
    expect(failure, 'Cross-trigger commits must not apply the same transition twice').toBe(false)
  } catch (e) { if (!failure) { s.cases['I-HARNESS'] = { status: 'FAIL_FE', actual: stage }; save(s) } throw e instanceof Error && e.message.includes('Cross-trigger') ? e : new Error('Sanitized cross-trigger check at ' + stage) }
  finally { await actors.close() }
})
