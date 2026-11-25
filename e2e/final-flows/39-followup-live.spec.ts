import { test, expect } from '@playwright/test'
import fs from 'node:fs'
import process from 'node:process'
import crypto from 'node:crypto'
import { Actors, api } from './harness.js'
import { ownProduct, safeWrites } from './followup-owned.js'
import { captureEvidence } from '../helpers/evidence.js'

const file = 'e2e-private/followup-20261120.json'
type State = { runId: string; ids: Record<string, number>; cases: Record<string, unknown>; observations: Record<string, unknown>; learner?: { username: string; password: string; id: number } }
const load = (): State => fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : { runId: 'FOLLOWUP_20261120_' + Date.now().toString(36), ids: {}, cases: {}, observations: {} }
const save = (s: State) => fs.writeFileSync(file, JSON.stringify(s, null, 2))

test('FOLLOWUP 1 configured prerequisite live discovery without changing chain regulations', async ({ browser }, info) => {
  const s = load(), actors = new Actors(browser, String(info.project.use.baseURL), 'e2e-private/followup-20261120-operations.json')
  try {
    const system = await (await fetch('http://localhost:5113/api/v1/system/info')).json()
    expect(system.commit).toBe('f76c8d0bf343fa86099a85ae1cde85ede329fd7c'); expect(system.ready).toBe(true)
    s.observations.system = system
    const tm = await actors.login('TRAINING_MANAGER')
    s.observations.origins = await tm.evaluate(async () => { const { apiBaseUrl, isDemoMode } = await import(/* @vite-ignore */ String('/src/constants/config.ts')); return { frontend: location.origin, api: new URL(apiBaseUrl).origin, demoMode: isDemoMode } })
    expect((s.observations.origins as { demoMode: boolean }).demoMode).toBe(false)
    const rules = await api(tm, 'TrainingRegulations.List'); expect(rules.ok).toBe(true)
    const regulations = rules.data as unknown as { id: number; courseType: string; prerequisiteType: string | null; effectiveFrom: string; mandatoryForRole: string | null }[]
    s.observations.regulations = regulations.map(r => ({ id: r.id, courseType: r.courseType, prerequisiteType: r.prerequisiteType, effectiveFrom: r.effectiveFrom, mandatoryForRole: r.mandatoryForRole }))
    const today = new Date().toISOString().slice(0, 10)
    const types = [...new Set(regulations.map(r => r.courseType))]
    s.observations.inForce = types.map(type => regulations.filter(r => r.courseType === type && r.effectiveFrom <= today).sort((a, b) => b.effectiveFrom.localeCompare(a.effectiveFrom) || b.id - a.id)[0]).filter(Boolean)
    if (!(s.observations.inForce as typeof regulations).some(r => r.prerequisiteType !== null)) for (const id of ['P02', 'P03', 'P04-CONFIGURED', 'P05']) s.cases[id] = { status: 'BLOCKED_DATA', expected: 'Existing configured prerequisite on isolated test scope', actual: 'All four in-force regulation prerequisites null; only chain-wide regulation API exists; writes forbidden by scope' }
    save(s)
  } finally { await actors.close() }
})

test('FOLLOWUP 1 P01 fresh own PRODUCT assignment without induction and F5 UI', async ({ browser }, info) => {
  test.skip(process.env.E2E_ALLOW_BUSINESS_WRITES !== 'true', 'Owned local test data only')
  test.setTimeout(120_000)
  const s = load(), actors = new Actors(browser, String(info.project.use.baseURL), 'e2e-private/followup-20261120-operations.json')
  try {
    const admin = await actors.login('ADMIN'), rd = await actors.login('RD_MANAGER'), specialist = await actors.login('RD_SPECIALIST'), trainer = await actors.login('TRAINER'), tm = await actors.login('TRAINING_MANAGER')
    await safeWrites(rd)
    const graph = await ownProduct(admin, specialist, rd, trainer, s.ids, 'P01', s.runId, () => save(s))
    const instructor = await api(trainer, 'Auth.Me'), branchId = Number(instructor.data.branchId); expect(branchId).toBeGreaterThan(0)
    if (!s.learner) {
      const username = s.runId.toLowerCase() + '_u', password = 'T!' + crypto.randomBytes(18).toString('base64url') + '9a'
      const made = await api(admin, 'Users.Create', {}, { username, password, fullName: s.runId + ' synthetic learner', email: username + '@example.invalid', role: 'TRAINEE', branchId })
      expect(made.ok).toBe(true); s.learner = { username, password, id: Number(made.data.id) }; save(s)
    }
    const learner = await actors.loginGenerated(s.learner.username, s.learner.password)
    expect((await api(learner, 'Certificates.Mine')).data).toEqual([])
    const assigned = await api(tm, 'Assignments.Assign', {}, { courseId: graph.courseId, branchId, employeeIds: [s.learner.id], allTrainees: false })
    expect(assigned.ok).toBe(true)
    const mine = (await api(learner, 'Enrollments.Mine')).data as unknown as { id: number; courseId: number }[]
    const enrolled = mine.find(e => e.courseId === graph.courseId)!; expect(enrolled).toBeTruthy(); s.ids.P01Enrollment = enrolled.id; save(s)
    await learner.goto('/barista/learning/' + enrolled.id); await expect(learner.locator('main h1').first()).toContainText(s.runId)
    await learner.reload(); await expect(learner.locator('main h1').first()).toContainText(s.runId)
    expect((await api(learner, 'Enrollments.Get', { id: enrolled.id })).data.courseId).toBe(graph.courseId)
    await captureEvidence(learner, { runId: s.runId, caseId: 'P01', role: 'TRAINEE', routeTemplate: '/barista/learning/:id', phase: 'retest', scope: 'LIVE_UI', result: 'PASS', assertion: 'Fresh learner no certificate/induction; own published PRODUCT assigned and survives F5' })
    s.cases.P01 = { status: 'PASS_LIVE_UI', courseId: graph.courseId, userId: s.learner.id, enrollmentId: enrolled.id, actual: 'No certificates, real assignment accepted, own learning page after F5 reads same enrollment' }; save(s)
  } finally { await actors.close() }
})

test('FOLLOWUP 2 legacy discovery read-only, preserve shared actions', async ({ browser }, info) => {
  const s = load(), actors = new Actors(browser, String(info.project.use.baseURL), 'e2e-private/followup-20261120-operations.json')
  try {
    const qa = await actors.login('QUALITY_AUDITOR')
    const listed = await api(qa, 'CorrectiveActions.List', {}, undefined, { page: 1, size: 100, sort: 'id,asc' }); expect(listed.ok).toBe(true)
    expect(Number(listed.data.total)).toBeLessThanOrEqual(100)
    const actions = listed.data.items as { id: number; branchAuditId: number; branchId: number; createdAt: string; description: string; retrainingRequired: boolean; status: string; obligations: { id: number; employeeId: number; legacy: boolean; completed: boolean; enrollmentId: number | null; status: string }[] }[]
    s.observations.legacyActions = actions.map(a => ({ id: a.id, branchAuditId: a.branchAuditId, branchId: a.branchId, createdAt: a.createdAt, description: a.description, retrainingRequired: a.retrainingRequired, status: a.status, obligations: a.obligations }))
    const candidates = actions.filter(a => a.obligations.some(o => o.legacy))
    for (const candidate of candidates) {
      const audit = await api(qa, 'BranchAudits.Get', { id: candidate.branchAuditId }); expect(audit.ok).toBe(true)
      s.observations['legacyAudit' + candidate.id] = { id: audit.data.id, recipeVersionId: audit.data.recipeVersionId, auditedAt: audit.data.auditedAt, comment: audit.data.comment, correctiveActionId: audit.data.correctiveActionId }
      await qa.goto('/quality-auditor/corrective-actions/' + candidate.id + '?section=retraining')
      await qa.getByRole('tab', { name: 'Học lại', exact: true }).click()
      await expect(qa.getByRole('heading', { name: 'Nghĩa vụ học lại hiện tại' })).toBeVisible()
      await captureEvidence(qa, { runId: s.runId, caseId: 'LEGACY-' + candidate.id, role: 'QUALITY_AUDITOR', routeTemplate: '/quality-auditor/corrective-actions/:id', phase: 'retest', scope: 'LIVE_UI', result: 'PASS', assertion: 'Read actual server legacy obligation; no assignment/exemption/close on shared action', masks: ['article h3', '.record-summary'] })
    }
    s.cases['L-DISCOVERY'] = { status: 'PASS_LIVE_API', listed: actions.length, legacyIds: candidates.map(a => a.id), actual: 'Read-only server obligations/createdAt/audit provenance; no synthetic legacy records' }
    s.cases['L01-UI'] = { status: candidates.length ? 'PASS_LIVE_UI' : 'BLOCKED_DATA', actionIds: candidates.map(a => a.id), actual: 'Actual legacy pending/unlinked displayed, never marked complete from history; close not submitted on shared action' }
    for (const id of ['L01-GATE', 'L02', 'L04', 'L05', 'L06-LIVE']) s.cases[id] = { status: 'BLOCKED_DATA', actual: 'Legacy1/2 name shared user10; no exclusive owned legacy action for mutation; no migration/SQL synthetic backfill run' }
    save(s)
  } finally { await actors.close() }
})

test('FOLLOWUP 3 cross-trigger sequential and bounded concurrent commits with audit readback', async ({ browser }, info) => {
  test.skip(process.env.E2E_ALLOW_BUSINESS_WRITES !== 'true', 'Fresh owned graphs only')
  test.setTimeout(180_000)
  const s = load(), actors = new Actors(browser, String(info.project.use.baseURL), 'e2e-private/followup-20261120-operations.json')
  let stage = 'owned graph setup', failure = false
  try {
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

test('FOLLOWUP 4 inspect original ENDED pilot readiness, missing trading dates and allowed decision', async ({ browser }, info) => {
  const s = load(), actors = new Actors(browser, String(info.project.use.baseURL), 'e2e-private/followup-20261120-operations.json')
  try {
    const rd = await actors.login('RD_MANAGER'), admin = await actors.login('ADMIN')
    const old = JSON.parse(fs.readFileSync('e2e-private/final-flows-manifest.json', 'utf8'))
    const pilot = await api(rd, 'Pilots.Get', { id: old.ids.pilot }); expect(pilot.ok).toBe(true)
    expect(pilot.data.recipeVersionId).toBe(old.ids.version); expect(pilot.data.recipeId).toBe(old.ids.recipe); expect(String(pilot.data.name)).toContain(old.runId); expect(pilot.data.state).toBe('ENDED')
    s.ids.pilot = old.ids.pilot
    const ready = await api(rd, 'Pilots.Readiness', { id: s.ids.pilot }), evaluation = await api(rd, 'Pilots.Evaluation', { id: s.ids.pilot })
    expect(ready.ok && evaluation.ok).toBe(true)
    const sales = await api(rd, 'Sales.List', {}, undefined, { recipeId: old.ids.recipe, from: pilot.data.startDate, to: pilot.data.endDate, size: 100 }); expect(sales.ok).toBe(true); expect(Number(sales.data.total)).toBeLessThanOrEqual(100)
    const trace = await api(rd, 'AuditLog.Trace', { entityType: 'RecipeVersion', entityId: old.ids.version }); expect(trace.ok).toBe(true)
    const certs = trace.data.certifiedStaff as { id: number; userId: number; branchId: number | null; status: string; issuedAt: string; courseId: number }[]
    const userStates = []
    for (const id of [...new Set(certs.map(c => c.userId))]) { const user = await api(admin, 'Users.Get', { id }); expect(user.ok).toBe(true); userStates.push({ userId: id, status: user.data.status, branchId: user.data.branchId }) }
    const rows = sales.data.items as { branchId: number; tradingDate: string; cupsSold: number; recipeVersionId: number }[]
    const missing = []
    for (const branch of pilot.data.branches as { branchId: number; wentLiveAt: string | null }[]) {
      const live = branch.wentLiveAt ? new Date(Date.parse(branch.wentLiveAt) + 7 * 3600_000).toISOString().slice(0, 10) : null
      const start = live && live > String(pilot.data.startDate) ? live : String(pilot.data.startDate)
      const absent = []
      if (live) for (let day = start; day <= String(pilot.data.endDate); day = new Date(Date.parse(day + 'T00:00:00Z') + 86400_000).toISOString().slice(0, 10)) if (!rows.some(r => r.branchId === branch.branchId && r.tradingDate === day && r.recipeVersionId === old.ids.version)) absent.push(day)
      missing.push({ branchId: branch.branchId, wentLiveAt: branch.wentLiveAt, missingDates: absent })
    }
    s.observations.pilot = pilot.data; s.observations.pilotReadiness = ready.data; s.observations.pilotEvaluation = evaluation.data; s.observations.pilotMissing = missing
    s.observations.pilotCertified = certs.map(c => ({ certificateId: c.id, userId: c.userId, status: c.status, branchId: c.branchId, issuedAt: c.issuedAt, courseId: c.courseId }))
    s.observations.pilotUserStates = userStates
    s.cases.PIL01 = { status: 'PASS_LIVE_API', actual: ready.data, assertion: 'Read current active user+VALID exact-SOP certificate coverage separately from trading-day coverage' }
    s.cases.PIL02 = { status: 'BLOCKED_DATA', actual: { missing, coverageComplete: evaluation.data.coverageComplete, overall: evaluation.data.overall }, assertion: 'No historical sales invented or criteria changed to manufacture rollout success' }
    await rd.goto('/rd-manager/pilots/' + s.ids.pilot); await expect(rd.locator('main h1').first()).toContainText(old.runId)
    await captureEvidence(rd, { runId: s.runId, caseId: 'PILOT-EVALUATION', role: 'RD_MANAGER', routeTemplate: '/rd-manager/pilots/:id', phase: 'retest', scope: 'LIVE_UI', result: 'PASS', assertion: 'Actual original ENDED pilot; evaluation and readiness read from live endpoints' })
    save(s)
  } finally { await actors.close() }
})

test('FOLLOWUP 4 finalize original ENDED test pilot with REVISE and immutable readback', async ({ browser }, info) => {
  test.skip(process.env.E2E_ALLOW_BUSINESS_WRITES !== 'true', 'Explicitly requested original test pilot decision')
  const s = load(), actors = new Actors(browser, String(info.project.use.baseURL), 'e2e-private/followup-20261120-operations.json')
  try {
    const rd = await actors.login('RD_MANAGER'), tm = await actors.login('TRAINING_MANAGER'), admin = await actors.login('ADMIN')
    await safeWrites(rd)
    const old = JSON.parse(fs.readFileSync('e2e-private/final-flows-manifest.json', 'utf8'))
    expect(s.ids.pilot).toBe(old.ids.pilot)
    const pilot = await api(rd, 'Pilots.Get', { id: s.ids.pilot }); expect(pilot.data.state).toBe('ENDED'); expect(pilot.data.recipeCode).toBe(old.runId); expect(pilot.data.recipeVersionId).toBe(old.ids.version)
    const params = { id: s.ids.pilot }
    if (!s.observations.pilotLaunchBefore) { const launches = await api(rd, 'BranchLaunchStatus.List', {}, undefined, { recipeId: old.ids.recipe }); expect(launches.ok).toBe(true); s.observations.pilotLaunchBefore = launches.data; save(s) }
    if (!pilot.data.decision) {
      expect((await api(tm, 'Pilots.Decide', params, { decision: 'REVISE', note: s.runId + ' unauthorized test' })).status).toBe(403)
      expect((await api(rd, 'Pilots.Decide', params, { decision: null })).status).toBe(400)
      expect((await api(rd, 'Pilots.Get', params)).data.decision).toBeNull()
      s.cases.PIL03 = { status: 'PASS_LIVE_API', actual: 'TM403 and missing decision400; GET still no decision. Source does not prohibit decisions solely for incomplete evaluation' }; save(s)
      await rd.goto('/rd-manager/pilots/' + s.ids.pilot)
      await rd.getByRole('button', { name: 'Ghi quyết định', exact: true }).click()
      await rd.locator('#decision').selectOption('REVISE')
      await rd.locator('#note').fill(s.runId + ' REVISE: historical synthetic pilot has only1/8 trading days (05-11 November missing); no invented sales or rollout success; coverage staff already4/2.')
      const decided = rd.waitForResponse(r => r.request().method() === 'POST' && new URL(r.url()).pathname === '/api/v1/pilots/' + s.ids.pilot + '/decision')
      await rd.getByRole('dialog').locator('button[type=submit]').click(); expect((await decided).status()).toBe(200)
      await rd.getByRole('dialog').locator('footer').getByRole('button', { name: 'Đóng', exact: true }).click()
    }
    const after = await api(rd, 'Pilots.Get', params), decision = after.data.decision as { decision: string; decidedAt: string; evaluated: { overall: string; coverageComplete: boolean } }
    expect(decision.decision).toBe('REVISE'); expect(decision.evaluated.overall).toBe('INCOMPLETE'); expect(decision.evaluated.coverageComplete).toBe(false)
    const repeated = await Promise.all([api(rd, 'Pilots.Decide', params, { decision: 'REVISE' }), api(rd, 'Pilots.Decide', params, { decision: 'REVISE' })])
    expect(repeated.map(r => r.rule)).toEqual(['BR-27', 'BR-27'])
    const persisted = await api(rd, 'Pilots.Get', params); expect(persisted.data.decision).toEqual(after.data.decision)
    const audit = await api(admin, 'AuditLog.List', {}, undefined, { entityType: 'PilotProgram', entityId: s.ids.pilot, action: 'DECIDE', size: 100 }); expect(audit.ok).toBe(true); expect(Number(audit.data.total)).toBe(1)
    const launch = await api(rd, 'BranchLaunchStatus.List', {}, undefined, { recipeId: old.ids.recipe })
    expect(launch.data).toEqual(s.observations.pilotLaunchBefore)
    await rd.goto('/rd-manager/pilots/' + s.ids.pilot); await rd.reload(); await expect(rd.getByRole('button', { name: 'Ghi quyết định', exact: true })).toHaveCount(0)
    for (const width of [1440, 768, 390, 360]) {
      await rd.setViewportSize({ width, height: 1000 }); expect(await rd.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true)
      await captureEvidence(rd, { runId: s.runId, caseId: 'PILOT-REVISE', role: 'RD_MANAGER', routeTemplate: '/rd-manager/pilots/:id', phase: 'retest', scope: 'LIVE_UI', result: 'PASS', assertion: 'Original pilot ENDED/REVISE after F5; decision cannot be recorded twice; evaluation snapshot still incomplete' })
    }
    s.cases.PIL04 = { status: 'PASS_LIVE_UI', pilotId: s.ids.pilot, actual: { state: persisted.data.state, decision: decision.decision, evaluated: decision.evaluated, repeated: repeated.map(r => r.rule), decisionAuditCount: audit.data.total }, assertion: 'Original test pilot finalized REVISE via UI; no alternate decisions on same pilot; repeat preserves snapshot' }
    s.cases.PIL05 = { status: 'PASS_LIVE_API', actual: 'REVISE creates no rollout or automatic go-live; existing branch launch preserved', launchReadback: launch.data }
    save(s)
  } finally { await actors.close() }
})

test('FOLLOWUP readback regression current G19 duties and same-trigger committed/stale headers', async ({ browser }, info) => {
  const s = load(), actors = new Actors(browser, String(info.project.use.baseURL), 'e2e-private/followup-20261120-operations.json')
  try {
    const qa = await actors.login('QUALITY_AUDITOR'), rd = await actors.login('RD_MANAGER')
    const merge = JSON.parse(fs.readFileSync('e2e-private/merge-20261120.json', 'utf8'))
    const action = await api(qa, 'CorrectiveActions.Get', { id: merge.ids.action })
    expect(action.data.status).toBe('CLOSED'); expect((action.data.obligations as { completed: boolean }[]).every(o => o.completed)).toBe(true)
    await qa.goto('/quality-auditor/corrective-actions/' + merge.ids.action + '?section=retraining'); await qa.getByRole('tab', { name: 'Học lại', exact: true }).click()
    await expect(qa.getByText('Đã đạt nghĩa vụ học lại', { exact: true })).toHaveCount(2)
    const ids = merge.cases['IMPACT-CONCURRENT-LIVE'].runIds as string[]
    const headers = await Promise.all(ids.map(runId => api(rd, 'ImpactAnalysis.Get', { runId })))
    expect(headers.filter(h => h.data.committed === true)).toHaveLength(1); expect(headers.filter(h => h.data.committed === false)).toHaveLength(1)
    s.cases['REG-CHECKPOINT'] = { status: 'PASS_LIVE_UI', actual: 'Fresh readback of prior G19 action duties still completed; new closed-history handling does not hide recorded obligations; prior same-trigger winner/loser persist', assertion: 'Current read regression, not a rerun of historical learning lifecycle' }; save(s)
  } finally { await actors.close() }
})
