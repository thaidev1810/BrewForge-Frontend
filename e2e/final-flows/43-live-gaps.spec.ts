import { test, expect } from '@playwright/test'
import fs from 'node:fs'
import crypto from 'node:crypto'
import process from 'node:process'
import { execFileSync } from 'node:child_process'
import { Actors, api, identity, upload } from './harness.js'
import { readEveryLesson } from './owned-course.js'
import { safeWrites, ownProduct } from './followup-owned.js'
import { captureEvidence } from '../helpers/evidence.js'
const file = 'e2e-private/live-gaps-20261120.json'
type State = { runId: string; createdAt: string; system?: unknown; ids: Record<string, number>; users: { id: number; username: string }[]; cases: Record<string, unknown>; preparation: string; inventory?: unknown; steps?: Record<string, unknown> }
const load = (): State => fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : { runId: 'GAPS_20261120_' + Date.now().toString(36), createdAt: new Date().toISOString(), ids: {}, users: [], cases: {}, preparation: 'NEW' }
const save = (s: State) => { fs.mkdirSync('e2e-private', { recursive: true }); fs.writeFileSync(file, JSON.stringify(s, null, 2)) }
test.afterEach(async ({ browser }, info) => {
  void browser
  const s = load(); s.steps ??= {}
  s.steps[info.title] = { status: info.status, at: new Date().toISOString(), resume: info.status === 'passed' ? 'Read existing IDs before repeating writes' : 'Reconcile manifest IDs and server before any POST; preserve original failure', error: info.error ? String(info.error.message).split('\n')[0].split(String.fromCharCode(27)).join('') : undefined }
  save(s)
})

test('GAPS preflight and bounded preparation then live bulk pagination', async ({ browser }, info) => {
  test.setTimeout(240_000)
  const s = load(), actors = new Actors(browser, String(info.project.use.baseURL), 'e2e-private/live-gaps-operations.json')
  try {
    const system = await (await fetch('http://localhost:5113/api/v1/system/info')).json()
    expect(system.ready).toBe(true); s.system = system
    expect(system.commit).toBe(execFileSync('git', ['-C', '../backend', 'rev-parse', 'HEAD'], { encoding: 'utf8' }).trim())
    const admin = await actors.login('ADMIN'), tm = await actors.login('TRAINING_MANAGER'), trainer = await actors.login('TRAINER')
    const who = await identity(trainer); s.ids.branch = who.branchId!
    const directory = await api(tm, 'UserLookup.Lookup', {}, undefined, { branchId: who.branchId, page: 1, size: 20, includeInactive: false, sort: 'fullName,asc' }); expect(directory.ok).toBe(true)
    const total = Number(directory.data.total), needed = Math.max(0, 21 - total)
    expect(needed).toBeLessThanOrEqual(4)
    s.inventory = { ...s.inventory as object, branchId: who.branchId, pageSize: 20, directoryTotal: total, additionalNeeded: needed, reused: 'Branch only; baseline PRODUCT21/SOP23/enrollments163-164/certificate18 are read-only', planned: 'At most4 TRAINER accounts, one own PRODUCT/SOP graph; sequential requests; no notifications sent outside app' }; save(s)
    if (process.env.E2E_ALLOW_BUSINESS_WRITES !== 'true') return
    await safeWrites(trainer)
    if (s.preparation === 'UNCERTAIN') throw new Error('Previous preparation uncertain: reconcile recorded identifiers before any further POST')
    const specialist = await actors.login('RD_SPECIALIST'), rd = await actors.login('RD_MANAGER')
    s.preparation = 'UNCERTAIN'; save(s)
    const targetUsers = s.users.length + needed
    for (let i = s.users.length; i < targetUsers && i < 4; i++) {
      const username = s.runId.toLowerCase() + '_p' + i
      const lookup = await api(tm, 'UserLookup.Lookup', {}, undefined, { q: username, branchId: who.branchId, size: 20 })
      const existing = (lookup.data.items as { id: number; username: string }[]).find(u => u.username === username)
      if (existing) { s.users.push({ id: existing.id, username }); save(s); continue }
      const made = await api(admin, 'Users.Create', {}, { username, password: 'T!' + crypto.randomBytes(20).toString('base64url') + '9a', fullName: (i === 0 ? 'AAA ' : 'ZZZ ') + s.runId + ' learner ' + i, email: username + '@example.invalid', role: 'TRAINER', branchId: who.branchId })
      expect(made.ok).toBe(true); s.users.push({ id: Number(made.data.id), username }); save(s)
    }
    const product = await ownProduct(admin, specialist, rd, trainer, s.ids, 'Bulk', s.runId, () => save(s))
    s.preparation = 'READY'; save(s)
    const all = await api(tm, 'UserLookup.Lookup', {}, undefined, { branchId: who.branchId, page: 1, size: 20, includeInactive: false, sort: 'fullName,asc' })
    const count = Number(all.data.total); expect(count).toBeGreaterThanOrEqual(21)
    const second = await api(tm, 'UserLookup.Lookup', {}, undefined, { branchId: who.branchId, page: 2, size: 20, includeInactive: false, sort: 'fullName,asc' })
    const firstId = s.users.find(u => (all.data.items as { id: number }[]).some(r => r.id === u.id))!.id
    const secondId = s.users.find(u => (second.data.items as { id: number }[]).some(r => r.id === u.id))!.id
    s.ids.selectedFirst = firstId; s.ids.selectedSecond = secondId; save(s)
    await tm.goto('/training-manager/assignments'); await tm.getByRole('button', { name: 'Thêm mới', exact: true }).click()
    const dialog = tm.getByRole('dialog'); await dialog.getByRole('combobox', { name: 'Khóa học', exact: true }).selectOption(String(product.courseId)); await dialog.getByRole('combobox', { name: 'Chi nhánh', exact: true }).selectOption(String(who.branchId))
    const picker = tm.locator('[data-field="employeeIds"]')
    await picker.locator('input[type=checkbox][value="' + firstId + '"]').check()
    const shot = async (caseId: string) => captureEvidence(tm, { runId: s.runId, caseId, role: 'TRAINING_MANAGER', routeTemplate: '/training-manager/assignments', scope: 'LIVE_UI', phase: 'retest', result: 'PASS', assertion: 'Actual server-paged directory, named test selections and readback', masks: ['[data-private-person]'] })
    await shot('A01-PAGE1'); await picker.getByRole('button', { name: 'Trang nhân viên sau', exact: true }).click()
    await picker.locator('input[type=checkbox][value="' + secondId + '"]').check(); await expect(picker.getByText('Đã chọn 2 người', { exact: false })).toBeVisible(); await shot('A01-PAGE2')
    const search = picker.getByPlaceholder('Tìm tên hoặc tên đăng nhập…')
    await search.fill(s.users.find(u => u.id === firstId)!.username); await expect(picker.locator('input[type=checkbox][value="' + firstId + '"]')).toBeChecked()
    await search.fill(''); await expect(picker.getByText('Trang 1 · ' + count + ' người', { exact: true })).toBeVisible()
    await expect(picker.getByText('Đã chọn 2 người', { exact: false })).toBeVisible()
    await tm.evaluate(async () => { const { store } = await import(/* @vite-ignore */ String('/src/app/store.ts')); const { backendApi } = await import(/* @vite-ignore */ String('/src/services/backend/operations.ts')); store.dispatch(backendApi.util.invalidateTags(['Users'])) })
    await expect(picker.locator('input[type=checkbox][value="' + firstId + '"]')).toBeChecked(); await expect(picker.getByText('Đã chọn 2 người', { exact: false })).toBeVisible(); await shot('A02-A03-DRAFT')
    const response = tm.waitForResponse(r => r.request().method() === 'POST' && new URL(r.url()).pathname.endsWith('/assignments'))
    tm.once('dialog', d => d.accept()); await dialog.locator('button[type=submit]').click(); const result = await response; expect(result.status()).toBe(201)
    expect((result.request().postDataJSON().employeeIds as number[]).sort()).toEqual([firstId, secondId].sort())
    const receipt = await result.json(); expect(receipt.skipped).toEqual([]); expect(receipt.enrollmentIds.length + receipt.alreadyEnrolled.length).toBe(2)
    await expect(dialog.getByRole('status')).toContainText('Giao mới:'); await shot('A04-RECEIPT')
    const repeat = await api(tm, 'Assignments.Assign', {}, { courseId: product.courseId, branchId: who.branchId, employeeIds: [firstId, secondId], allTrainees: false }); expect(repeat.ok).toBe(true); expect(repeat.data.enrollmentIds).toEqual([])
    await tm.reload(); const roster = await api(tm, 'Assignments.List', {}, undefined, { courseId: product.courseId, branchId: who.branchId, size: 100 })
    for (const id of [firstId, secondId]) expect((roster.data.items as { userId: number }[]).filter(r => r.userId === id)).toHaveLength(1)
    for (const id of ['A01', 'A02', 'A03', 'A04', 'A06']) s.cases[id] = { status: 'PASS_LIVE_UI', expected: 'Keep exact two selections across pages/search/refetch, exact POST and one enrollment per user after repeat/F5', actual: { selected: [firstId, secondId], courseId: product.courseId, directoryTotal: count } }
    save(s)
  } finally { await actors.close() }
})

test('GAPS mixed bulk and read-only legacy inventory', async ({ browser }, info) => {
  test.skip(process.env.E2E_ALLOW_BUSINESS_WRITES !== 'true', 'Owned PRODUCT assignments only')
  const s = load(), actors = new Actors(browser, String(info.project.use.baseURL), 'e2e-private/live-gaps-operations.json')
  try {
    const tm = await actors.login('TRAINING_MANAGER'), qa = await actors.login('QUALITY_AUDITOR'); await safeWrites(tm)
    const first = s.ids.selectedFirst, fresh = s.users.find(u => u.id !== first && u.id !== s.ids.selectedSecond)!.id
    await tm.goto('/training-manager/assignments'); await tm.getByRole('button', { name: 'Thêm mới', exact: true }).click()
    const dialog = tm.getByRole('dialog'); await dialog.getByRole('combobox', { name: 'Khóa học', exact: true }).selectOption(String(s.ids.BulkCourse)); await dialog.getByRole('combobox', { name: 'Chi nhánh', exact: true }).selectOption(String(s.ids.branch))
    const picker = tm.locator('[data-field="employeeIds"]')
    for (const id of [first, fresh]) { await picker.getByPlaceholder('Tìm tên hoặc tên đăng nhập…').fill(s.users.find(u => u.id === id)!.username); await picker.locator('input[type=checkbox][value="' + id + '"]').check() }
    const pending = tm.waitForResponse(r => r.request().method() === 'POST' && new URL(r.url()).pathname.endsWith('/assignments'))
    tm.once('dialog', d => d.accept()); await dialog.locator('button[type=submit]').click(); const response = await pending; expect(response.status()).toBe(201)
    const receipt = await response.json(); expect(receipt.alreadyEnrolled).toContain(first); expect(receipt.skipped).toEqual([])
    const roster = await api(tm, 'Assignments.List', {}, undefined, { courseId: s.ids.BulkCourse, branchId: s.ids.branch, size: 100 })
    for (const id of [first, fresh]) expect((roster.data.items as { userId: number }[]).filter(r => r.userId === id)).toHaveLength(1)
    await expect(dialog.getByRole('status')).toContainText('Đã có đăng ký:')
    await captureEvidence(tm, { runId: s.runId, caseId: 'A05', role: 'TRAINING_MANAGER', routeTemplate: '/training-manager/assignments', scope: 'LIVE_UI', phase: 'retest', result: 'PASS', assertion: 'Owned selected existing and fresh employee mixed receipt, readback each exactly one enrollment' })
    s.cases.A05 = { status: 'PASS_LIVE_UI', actual: { receipt, selected: [first, fresh] }, limitation: 'Wrong-scope UI entries disabled; no manufactured PRODUCT induction gate. Repeat may show both already after first successful mixed run.' }
    const listed = await api(qa, 'CorrectiveActions.List', {}, undefined, { size: 100, page: 1 }); expect(listed.ok).toBe(true)
    const legacy = (listed.data.items as { id: number; obligations: { legacy: boolean; employeeId: number; enrollmentId: number | null }[] }[]).filter(a => a.obligations.some(o => o.legacy))
    s.inventory = { ...s.inventory as object, legacy: legacy.map(a => ({ id: a.id, obligations: a.obligations.map(o => ({ legacy: o.legacy, employeeId: o.employeeId, enrollmentId: o.enrollmentId })) })) }
    for (const id of ['B01','B02','B03','B04','B05','B06']) s.cases[id] = { status: 'BLOCKED_DATA', actual: 'Real legacy migration020 backfill exists only on shared actions1/2 and shared employee10; no exclusive mutable fixture. No timestamp/flag/SQL/migration changes. Actual-source in-memory harness is isolated only.' }
    save(s)
  } finally { await actors.close() }
})

test('GAPS pilot preparation coverage gate and calendar-bound rollout checkpoint', async ({ browser }, info) => {
  test.skip(process.env.E2E_ALLOW_BUSINESS_WRITES !== 'true', 'Authorized local preparation only')
  test.setTimeout(240_000)
  const s = load(), actors = new Actors(browser, String(info.project.use.baseURL), 'e2e-private/live-gaps-operations.json')
  try {
    const rd = await actors.login('RD_MANAGER'), trainer = await actors.login('TRAINER'), tm = await actors.login('TRAINING_MANAGER')
    await safeWrites(rd)
    const saved = JSON.parse(fs.readFileSync('e2e-private/followup-20261120.json', 'utf8')).learner
    const other = await actors.loginGenerated(saved.username, saved.password, '/barista/dashboard')
    const assessorAccount = JSON.parse(fs.readFileSync('e2e-private/product-direct-20261120.json', 'utf8')).users[0]
    const assessor = await actors.loginGenerated(assessorAccount.username, assessorAccount.password, '/trainer/dashboard')
    const today = new Date(Date.now() + 7 * 3600_000).toISOString().slice(0, 10)
    if (!s.ids.pilot) {
      const existing = await api(rd, 'Pilots.List', {}, undefined, { recipeVersionId: s.ids.BulkVersion, size: 100 })
      const found = (existing.data.items as { id: number; name: string }[]).find(p => p.name === s.runId + ' pilot')
      if (found) s.ids.pilot = found.id
      else {
        const created = await api(rd, 'Pilots.Create', {}, { recipeVersionId: s.ids.BulkVersion, name: s.runId + ' pilot', startDate: today, endDate: today, minCertifiedStaff: 2, branchIds: [s.ids.branch], criteria: [{ type: 'ABSOLUTE', cupsPerDayPerBranch: 1 }] }); expect(created.ok).toBe(true); s.ids.pilot = Number(created.data.id)
      }
      save(s)
    }
    let pilot = await api(rd, 'Pilots.Get', { id: s.ids.pilot }); expect(pilot.data.name).toBe(s.runId + ' pilot')
    if (pilot.data.state === 'DRAFT') expect((await api(rd, 'Pilots.Start', { id: s.ids.pilot })).ok).toBe(true)
    if (!s.cases.C01) {
      const refused = await api(rd, 'Pilots.GoLive', { id: s.ids.pilot, branchId: s.ids.branch }); expect(refused.status).toBe(409); expect(refused.rule).toBe('BR-23')
      s.cases.C01 = { status: 'PASS_LIVE_API', expected: 'Not enough certified staff cannot go-live', actual: '409 BR-23' }; save(s)
    }
    const course = await api(trainer, 'Courses.Get', { id: s.ids.BulkCourse })
    for (const [learner, evaluator] of [[trainer, assessor], [other, trainer]]) {
      const who = await identity(learner)
      const assigned = await api(tm, 'Assignments.Assign', {}, { courseId: s.ids.BulkCourse, branchId: s.ids.branch, employeeIds: [who.id], allTrainees: false }); expect(assigned.ok).toBe(true)
      const mine = await api(learner, 'Enrollments.Mine')
      const inductionBefore = (mine.data as unknown as { id: number; courseType: string }[]).filter(e => e.courseType === 'INDUCTION').map(e => e.id)
      s.cases['PILOT-INDUCTION-HISTORY-' + who.id] = { status: 'PASS_LIVE_API', reusedHistoricalIds: inductionBefore, actual: 'Existing historical enrollment only; no INDUCTION assignment or completion in this run' }; save(s)
      const enrollment = (mine.data as unknown as { id: number; courseId: number; state: string }[]).find(e => e.courseId === s.ids.BulkCourse)!
      s.ids['pilotLearner' + who.id] = enrollment.id; save(s)
      if (enrollment.state === 'PASSED') continue
      await readEveryLesson(learner, enrollment.id)
      const attempts = await api(learner, 'Enrollments.QuizAttempts', { id: enrollment.id })
      if (!(attempts.data as unknown as { passed: boolean }[]).some(a => a.passed)) {
        const quiz = await api(learner, 'Enrollments.Quiz', { id: enrollment.id })
        expect((await api(learner, 'Enrollments.AttemptQuiz', { id: enrollment.id }, { answers: (quiz.data.questions as { id: number }[]).map(q => ({ questionId: q.id, selectedOption: 'A' })) })).data.passed).toBe(true)
      }
      const recording = await upload(evaluator, 'Enrollments.UploadPracticalVideo', { id: enrollment.id }, 'e2e/fixtures/technical-training.webm'); expect(recording.ok).toBe(true)
      const evaluated = await api(evaluator, 'Enrollments.EvaluatePractical', { id: enrollment.id }, { practicalVideoId: recording.data.id, items: (course.data.practicalChecklist as { recipeStepId: number }[]).map(i => ({ recipeStepId: i.recipeStepId, passed: true })) }); expect(evaluated.data.enrollmentState).toBe('PASSED')
    }
    const ready = await api(rd, 'Pilots.Readiness', { id: s.ids.pilot }); expect(ready.ok).toBe(true)
    expect((ready.data.branches as { certifiedCount: number; coverageMet: boolean }[])[0].certifiedCount).toBe(2)
    expect((ready.data.branches as { coverageMet: boolean }[])[0].coverageMet).toBe(true)
    s.cases.C02 = { status: 'PASS_LIVE_API', expected: 'Two certificates on own SOP/branch', actual: ready.data }; save(s)
    await rd.goto('/rd-manager/pilots/' + s.ids.pilot)
    await expect(rd.getByRole('heading', { name: s.runId + ' pilot', exact: true })).toBeVisible()
    const current = await api(rd, 'Pilots.Get', { id: s.ids.pilot })
    if ((current.data.branches as { readinessState: string }[])[0].readinessState !== 'LIVE') {
    const go = rd.getByRole('button', { name: 'Mở bán', exact: true })
    if (!(await api(rd, 'Pilots.Get', { id: s.ids.pilot })).data.branches) throw new Error('Missing pilot branches')
    await rd.locator('#live-branch').selectOption(String(s.ids.branch))
    await go.click()
    const dialog = rd.getByRole('dialog'); const branch = dialog.getByRole('combobox', { name: 'Chi nhánh', exact: true }); if (await branch.count()) await branch.selectOption(String(s.ids.branch))
    const response = rd.waitForResponse(r => r.request().method() === 'POST' && new URL(r.url()).pathname.endsWith('/go-live'))
    await dialog.locator('button[type=submit]').click(); expect((await response).status()).toBe(200)
    await dialog.locator('footer').getByRole('button', { name: 'Đóng', exact: true }).click(); await rd.reload()
    }
    pilot = await api(rd, 'Pilots.Get', { id: s.ids.pilot }); expect((pilot.data.branches as { readinessState: string }[])[0].readinessState).toBe('LIVE')
    await expect(rd.getByRole('heading', { name: s.runId + ' pilot', exact: true })).toBeVisible()
    await captureEvidence(rd, { runId: s.runId, caseId: 'C07-C08', role: 'RD_MANAGER', routeTemplate: '/rd-manager/pilots/:id', scope: 'LIVE_UI', phase: 'retest', result: 'PASS', assertion: 'Own pilot actual go-live UI and F5/readback; not rollout' })
    s.cases.C07 = { status: 'PASS_LIVE_UI', actual: 'PREPARING then certified coverage2/2 then go-live UI; LIVE after F5', pilotId: s.ids.pilot }
    s.cases.C08 = { status: 'PASS_LIVE_UI', actual: 'Pilot LIVE branches persisted after reload' }
    const evaluation = await api(rd, 'Pilots.Evaluation', { id: s.ids.pilot }); expect(evaluation.ok).toBe(true); s.cases.C03 = { status: 'PASS_LIVE_API', actual: evaluation.data }
    if (pilot.data.state === 'RUNNING') {
      const early = await api(rd, 'Pilots.Decide', { id: s.ids.pilot }, { decision: 'ROLLOUT', note: s.runId + ' early rejection check' }); expect(early.status).toBe(409); expect(early.rule).toBe('BR-27')
    }
    for (const id of ['C04', 'C05', 'C06']) s.cases[id] = { status: pilot.data.state === 'ENDED' ? 'NOT_RUN' : 'BLOCKED_TIME', expected: 'Actual ENDED pilot and ROLLOUT', actual: 'Prepare checkpoint never decides after end; run explicit ROLLOUT UI/concurrency/plan checkpoint after21-Nov00:00UTC+7. No clock/date edits' }
    save(s)
  } finally { await actors.close() }
})

test('GAPS pilot roles notification references and owned current-day sales', async ({ browser }, info) => {
  test.skip(process.env.E2E_ALLOW_BUSINESS_WRITES !== 'true', 'Owned current-day record only')
  const s = load(), actors = new Actors(browser, String(info.project.use.baseURL), 'e2e-private/live-gaps-operations.json')
  try {
    const rd = await actors.login('RD_MANAGER'), tm = await actors.login('TRAINING_MANAGER'), bm = await actors.login('BRANCH_MANAGER'); await safeWrites(rd)
    expect((await identity(bm)).branchId).toBe(s.ids.branch)
    expect((await api(tm, 'Pilots.Decide', { id: s.ids.pilot }, { decision: 'ROLLOUT' })).status).toBe(403)
    const wrong = await api(rd, 'Pilots.GoLive', { id: s.ids.pilot, branchId: 2 }); expect(wrong.status).toBe(404)
    s.cases.C09 = { status: 'PASS_LIVE_API', actual: 'TRAINING_MANAGER decide403; RD_MANAGER go-live branch outside pilot404', rule: wrong.rule }
    const tradingDate = new Date(Date.now() + 7 * 3600_000).toISOString().slice(0, 10)
    const sales = await api(bm, 'Sales.List', {}, undefined, { branchId: s.ids.branch, recipeId: s.ids.BulkRecipe, from: tradingDate, to: tradingDate, size: 100 }); expect(sales.ok).toBe(true)
    if (!(sales.data.items as unknown[]).length) {
      const made = await api(bm, 'Sales.Create', {}, { branchId: s.ids.branch, recipeId: s.ids.BulkRecipe, tradingDate, cupsSold: 1 }); expect(made.ok).toBe(true); s.ids.sale = Number(made.data.id); save(s)
    }
    s.cases['C03-SALES'] = { status: 'PASS_LIVE_API', actual: 'One synthetic cup for own LIVE recipe22/branch1 on current trading day only; no historical rows overwritten' }
    await bm.goto('/store-manager/notifications')
    const article = bm.locator('article').filter({ hasText: s.runId }).first(); await expect(article).toBeVisible()
    await article.getByRole('link', { name: 'Mở nội dung liên quan', exact: true }).click()
    await expect(bm).toHaveURL(new RegExp('/store-manager/pilots/' + s.ids.pilot + '$'))
    await expect(bm.locator('.detail-grid').first()).toContainText(s.runId + ' pilot')
    expect((await api(bm, 'Pilots.Get', { id: s.ids.pilot })).data.recipeVersionId).toBe(s.ids.BulkVersion)
    const evaluation = await api(rd, 'Pilots.Evaluation', { id: s.ids.pilot }); expect(evaluation.ok).toBe(true)
    expect(evaluation.data.coverageComplete).toBe(true)
    s.cases.C03 = { status: 'PASS_LIVE_API', actual: evaluation.data, expected: 'Own branch1/SOP24/date20-Nov, exactly1synthetic cup meets ABSOLUTE1 after current-day sale2' }
    await captureEvidence(bm, { runId: s.runId, caseId: 'C10', role: 'BRANCH_MANAGER', routeTemplate: '/store-manager/pilots/:id', scope: 'LIVE_UI', phase: 'retest', result: 'PASS', assertion: 'Actual in-app pilot go-live notification opens own authorized pilot reference; no external push' })
    s.cases.C10 = { status: 'PASS_LIVE_UI', actual: 'Branch manager inbox real notification reference opens pilot2 within role route' }; save(s)
  } finally { await actors.close() }
})

test('GAPS protected baseline read-only regression', async ({ browser }, info) => {
  const s = load(), actors = new Actors(browser, String(info.project.use.baseURL), 'e2e-private/live-gaps-operations.json')
  try {
    const prior = JSON.parse(fs.readFileSync('e2e-private/product-direct-20261120.json', 'utf8'))
    for (let i = 0; i < 2; i++) {
      const user = prior.users[i], page = await actors.loginGenerated(user.username, user.password, '/trainer/dashboard')
      const mine = await api(page, 'Enrollments.Mine'); expect((mine.data as unknown as { courseType: string }[]).filter(e => e.courseType === 'INDUCTION')).toHaveLength(0)
      if (i === 0) {
        expect((await api(page, 'Enrollments.Get', { id: 163 })).data.state).toBe('PASSED')
        const certificate = await api(page, 'Certificates.Get', { id: 18 }); expect(certificate.data.status).toBe('VALID'); expect(certificate.data.courseId).toBe(21); expect(certificate.data.recipeVersionId).toBe(23); expect(certificate.data.assessedById).toBe(5)
      }
    }
    s.cases.BASELINE = { status: 'PASS_LIVE_API', actual: 'Read-only PRODUCT21/SOP23/enrollment163 PASSED/certificate18 VALID assessor5; users30/31 still no INDUCTION' }; save(s)
    const trainer = await actors.login('TRAINER'), rd = await actors.login('RD_MANAGER')
    const account = JSON.parse(fs.readFileSync('e2e-private/followup-20261120.json', 'utf8')).learner
    const other = await actors.loginGenerated(account.username, account.password, '/barista/dashboard')
    for (const page of [trainer, other]) {
      const who = await identity(page), certs = await api(page, 'Certificates.Mine')
      const certificate = (certs.data as unknown as { id: number; courseId: number; recipeVersionId: number; status: string }[]).find(c => c.courseId === s.ids.BulkCourse)!
      expect(certificate.recipeVersionId).toBe(s.ids.BulkVersion); expect(certificate.status).toBe('VALID'); s.ids['pilotCertificate' + who.id] = certificate.id
    }
    const ready = await api(rd, 'Pilots.Readiness', { id: s.ids.pilot })
    const branch = (ready.data.branches as { certifiedCount: number; coverageMet: boolean; readinessState: string }[])[0]
    expect(branch.certifiedCount).toBe(2); expect(branch.coverageMet).toBe(true); expect(branch.readinessState).toBe('LIVE')
    s.inventory = { ...s.inventory as object, finalReadback: { pilotId: s.ids.pilot, branch, at: new Date().toISOString() } }; save(s)
  } finally { await actors.close() }
})
