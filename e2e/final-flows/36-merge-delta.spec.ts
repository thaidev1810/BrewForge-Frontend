import { test, expect, type Page } from '@playwright/test'
import fs from 'node:fs'
import crypto from 'node:crypto'
import process from 'node:process'
import ts from 'typescript'
import { Actors, api, identity, upload } from './harness.js'
import { readEveryLesson } from './owned-course.js'
import { captureEvidence } from '../helpers/evidence.js'

const file = 'e2e-private/merge-20261120.json'
type State = { runId: string; ids: Record<string, number>; users: { username: string; password: string; id: number }[]; cases: Record<string, unknown> }

test('MERGE fresh G-19 historical pass, dedup, two people, current-cycle completion and UI', async ({ browser }, info) => {
  test.skip(process.env.E2E_ALLOW_BUSINESS_WRITES !== 'true', 'Authorized local test writes only')
  test.setTimeout(240_000)
  const state: State = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : { runId: 'MERGE_20261120_' + Date.now().toString(36), ids: {}, users: [], cases: {} }
  const save = () => fs.writeFileSync(file, JSON.stringify(state, null, 2))
  const proof = (key: string, assertion: string, status = 'PASS_LIVE_API') => { state.cases[key] = { status, assertion }; save() }
  const actors = new Actors(browser, String(info.project.use.baseURL), 'e2e-private/merge-20261120-operations.json')
  let stage = 'safety and identity'
  try {
    const system = await (await fetch('http://localhost:5113/api/v1/system/info')).json()
    expect(system.commit).toBe('f76c8d0bf343fa86099a85ae1cde85ede329fd7c'); expect(system.ready).toBe(true)
    let email: Record<string, unknown> = {}
    for (const name of ['appsettings.json', 'appsettings.Development.json', 'appsettings.Local.json']) {
      const path = '../backend/src/BrewForge.Api/' + name
      if (fs.existsSync(path)) email = { ...email, ...(ts.parseConfigFileTextToJson(path, fs.readFileSync(path, 'utf8')).config?.Email ?? {}) }
    }
    expect(Boolean(email.From && (email.Host || email.PickupDirectory))).toBe(false)
    expect(Object.keys(process.env).some(k => /^(Email|Push)__/.test(k))).toBe(false)
    const admin = await actors.login('ADMIN'), tm = await actors.login('TRAINING_MANAGER'), trainer = await actors.login('TRAINER'), qa = await actors.login('QUALITY_AUDITOR')
    expect((await api(qa, 'Notifications.PushConfig')).data.enabled).toBe(false)
    const who = await identity(trainer); expect(who.branchId).toBeGreaterThan(0)
    const old = JSON.parse(fs.readFileSync('e2e-private/final-flows-manifest.json', 'utf8'))
    const courseId = Number(old.ids.course), versionId = Number(old.ids.version)
    const course = await api(trainer, 'Courses.Get', { id: courseId }); expect(course.data.title).toBe(old.runId + ' training'); expect(course.data.state).toBe('PUBLISHED')
    const questions = (await api(trainer, 'Courses.ListQuestions', { id: courseId })).data as unknown as { id: number; correctOption: string }[]
    expect(questions.length).toBeGreaterThan(0)
    async function pass(learner: Page, enrollmentId: number) {
      const current = await api(learner, 'Enrollments.Get', { id: enrollmentId }); if (current.data.state === 'PASSED') return
      await readEveryLesson(learner, enrollmentId)
      const quiz = await api(learner, 'Enrollments.AttemptQuiz', { id: enrollmentId }, { answers: questions.map(q => ({ questionId: q.id, selectedOption: q.correctOption })) })
      expect(quiz.ok, 'quiz accepted').toBe(true); expect(quiz.data.passed).toBe(true)
      const video = await upload(trainer, 'Enrollments.UploadPracticalVideo', { id: enrollmentId }, 'e2e/fixtures/technical-training.webm'); expect(video.ok).toBe(true)
      const evaluated = await api(trainer, 'Enrollments.EvaluatePractical', { id: enrollmentId }, { practicalVideoId: video.data.id, items: (course.data.practicalChecklist as { recipeStepId: number }[]).map(i => ({ recipeStepId: i.recipeStepId, lessonId: null, passed: true, note: state.runId + ' synthetic technical regression, not human competency evidence' })) })
      expect(evaluated.ok).toBe(true); expect(evaluated.data.enrollmentState).toBe('PASSED')
      const certs = (await api(learner, 'Certificates.Mine')).data as unknown as { enrollmentId: number; recipeVersionId: number; status: string }[]
      expect(certs.some(c => c.enrollmentId === enrollmentId && c.recipeVersionId === versionId && c.status === 'VALID')).toBe(true)
    }
    stage = 'dedicated learners and historical pass'
    const learners: Page[] = []
    for (let i = 0; i < 2; i++) {
      if (!state.users[i]) {
        const username = state.runId.toLowerCase() + '_u' + i, password = 'T!' + crypto.randomBytes(18).toString('base64url') + '9a'
        const made = await api(admin, 'Users.Create', {}, { username, password, fullName: state.runId + ' synthetic learner ' + i, email: username + '@example.invalid', role: 'TRAINEE', branchId: who.branchId })
        expect(made.ok).toBe(true); state.users[i] = { username, password, id: Number(made.data.id) }; save()
      }
      const u = state.users[i], learner = await actors.loginGenerated(u.username, u.password); learners.push(learner)
      const path = await api(learner, 'LearningPath.Mine')
      const product = (path.data.stages as { courseType: string; prerequisiteType: string | null; blocked: boolean }[]).find(s => s.courseType === 'PRODUCT')!
      expect(product.prerequisiteType).toBeNull(); expect(product.blocked).toBe(false)
      proof('PRODUCT-NO-INDUCTION', 'New dedicated learner PRODUCT path unblocked with null prerequisite before any induction pass')
      await api(tm, 'Assignments.Assign', {}, { courseId, branchId: who.branchId, employeeIds: [u.id], allTrainees: false })
      const mine = (await api(learner, 'Enrollments.Mine')).data as unknown as { id: number; courseId: number }[]
      const enrollment = mine.find(e => e.courseId === courseId)!; expect(enrollment).toBeTruthy()
      state.ids['prior' + i] ??= enrollment.id; save(); await pass(learner, state.ids['prior' + i])
    }
    if (!state.ids.action) {
      const made = await api(qa, 'BranchAudits.Create', {}, { branchId: who.branchId, recipeVersionId: versionId, comment: state.runId + ' synthetic regression', retrainingRequired: true, employeeIds: state.users.map(u => u.id), items: [{ criterion: state.runId + ' synthetic test', passed: false, critical: false }] })
      expect(made.ok).toBe(true); state.ids.audit = Number(made.data.id); state.ids.action = Number(made.data.correctiveActionId); save()
    }
    const params = { id: state.ids.action }
    const refuseClose = async () => { const result = await api(qa, 'CorrectiveActions.Close', params, { note: state.runId + ' must stay open' }); expect(result.status).toBe(409); expect(result.rule).toBe('RETRAINING_INCOMPLETE'); expect((await api(qa, 'CorrectiveActions.Get', params)).data.status).not.toBe('CLOSED') }
    stage = 'historical result cannot close'
    await refuseClose(); proof('G19-A', 'Both prior PASSED cycles predate fresh action; close409 RETRAINING_INCOMPLETE; persisted action open')
    stage = 'assign links new cycles and deduplicates'
    const assigned = await api(qa, 'CorrectiveActions.AssignRetraining', params, { courseId }); expect(assigned.ok).toBe(true)
    const action = await api(qa, 'CorrectiveActions.Get', params)
    const duties = action.data.obligations as { id: number; employeeId: number; enrollmentId: number; completed: boolean; courseId: number; recipeVersionId: number }[]
    expect(duties).toHaveLength(2)
    for (let i = 0; i < 2; i++) { const duty = duties.find(d => d.employeeId === state.users[i].id)!; expect(duty.enrollmentId).not.toBe(state.ids['prior' + i]); expect(duty.courseId).toBe(courseId); expect(duty.recipeVersionId).toBe(versionId); expect(duty.completed).toBe(false); state.ids['current' + i] = duty.enrollmentId }
    save(); await refuseClose(); proof('G19-B', 'Assigned but not passed new linked cycles refuse close409')
    const repeats = await Promise.all([api(qa, 'CorrectiveActions.AssignRetraining', params, { courseId }), api(qa, 'CorrectiveActions.AssignRetraining', params, { courseId })])
    for (const r of repeats) { expect(r.ok).toBe(true); expect(r.data.enrollmentIds).toEqual([]) }
    expect(((await api(qa, 'CorrectiveActions.Get', params)).data.obligations as { id: number }[]).map(d => d.id)).toEqual(duties.map(d => d.id))
    proof('G19-F', 'Two concurrent repeat assignments produce no new cycle or duty; linked IDs stable')
    stage = 'UI obligations four widths'
    await qa.goto('/quality-auditor/corrective-actions/' + state.ids.action + '?section=retraining')
    await qa.getByRole('tab', { name: 'Học lại', exact: true }).click()
    await expect(qa.getByRole('heading', { name: 'Nghĩa vụ học lại hiện tại' })).toBeVisible()
    for (const width of [1440, 768, 390, 360]) {
      await qa.setViewportSize({ width, height: 1000 }); expect(await qa.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true)
      await captureEvidence(qa, { runId: 'MERGE_20261120', caseId: 'OBLIGATIONS', role: 'QUALITY_AUDITOR', routeTemplate: '/quality-auditor/corrective-actions/:id', scope: 'LIVE_UI', phase: 'after', result: 'PASS', assertion: 'Actual assigned duties distinct from historical pass; four widths', masks: ['article h3', '.record-summary'] })
    }
    proof('OBLIGATIONS-UI', 'Live action duties visible at1440/768/390/360 without page overflow', 'PASS_LIVE_UI')
    stage = 'one of two incomplete'
    await pass(learners[0], state.ids.current0); await refuseClose(); proof('G19-C', 'First current duty passed; second incomplete keeps persisted action open409')
    stage = 'current obligations complete'
    await pass(learners[1], state.ids.current1)
    expect(((await api(qa, 'CorrectiveActions.Get', params)).data.obligations as { completed: boolean }[]).every(d => d.completed)).toBe(true)
    expect((await api(qa, 'CorrectiveActions.Close', params, { note: state.runId + ' both synthetic retraining cycles passed' })).ok).toBe(true)
    expect((await api(qa, 'CorrectiveActions.Get', params)).data.status).toBe('CLOSED')
    proof('G19-D', 'Both exact linked cycles passed with certificates; close succeeds and GET persists CLOSED')
  } catch { proof('FAILURE', 'Failed stage: ' + stage, 'FAIL'); throw new Error('Sanitized merge regression failed at ' + stage) }
  finally { await actors.close() }
})

test('MERGE dedicated account role, branch, password revocation and refresh single-use', async ({ browser }, info) => {
  test.skip(process.env.E2E_ALLOW_BUSINESS_WRITES !== 'true', 'Dedicated local test account only')
  test.setTimeout(120_000)
  const state: State = JSON.parse(fs.readFileSync(file, 'utf8')), user = state.users[1]
  const save = () => fs.writeFileSync(file, JSON.stringify(state, null, 2))
  const proof = (key: string, assertion: string) => { state.cases[key] = { status: 'PASS_LIVE_API', assertion }; save() }
  const actors = new Actors(browser, String(info.project.use.baseURL), 'e2e-private/merge-20261120-operations.json')
  let stage = 'dedicated actor'
  try {
    const admin = await actors.login('ADMIN')
    const original = await api(admin, 'Users.Get', { id: user.id }); expect(original.data.username).toBe(user.username)
    const body = { ...original.data, role: 'TRAINEE', password: null }
    expect((await api(admin, 'Users.Update', { id: user.id }, body)).ok).toBe(true)
    let learner = await actors.loginGenerated(user.username, user.password)
    const snapshot = (page: Page) => page.evaluateHandle(async () => { const { store } = await import(/* @vite-ignore */ String('/src/app/store.ts')); return { accessToken: store.getState().auth.accessToken, refreshToken: store.getState().auth.refreshToken } })
    const rawMe = async (page: Page, tokens: Awaited<ReturnType<typeof snapshot>>) => page.evaluate(async pair => {
      const { authTransport } = await import(/* @vite-ignore */ String('/src/services/apiClient.ts'))
      const { normalizeApiError } = await import(/* @vite-ignore */ String('/src/services/apiError.ts'))
      try { await authTransport.get('/auth/me', { headers: { Authorization: 'Bearer ' + pair.accessToken } }); return '' } catch (e) { return normalizeApiError(e).rule }
    }, tokens)
    stage = 'role revocation'
    const roleTokens = await snapshot(learner)
    const changedRole = await api(admin, 'Users.Update', { id: user.id }, { ...body, role: 'TRAINER' })
    stage = 'role update ' + changedRole.status + '/' + changedRole.rule; expect(changedRole.ok).toBe(true)
    expect(await rawMe(learner, roleTokens)).toBe('SESSION_REVOKED')
    stage = 'role new login'
    learner = await actors.loginGenerated(user.username, user.password, '/trainer/dashboard')
    stage = 'role new identity'; expect((await api(learner, 'Auth.Me')).data.role).toBe('TRAINER')
    const restoredTokens = await snapshot(learner)
    stage = 'role restore'; expect((await api(admin, 'Users.Update', { id: user.id }, { ...body, role: 'TRAINEE' })).ok).toBe(true)
    expect(await rawMe(learner, restoredTokens)).toBe('SESSION_REVOKED')
    proof('AUTH-ROLE', 'Own test account role change invalidates old identity; new login has new role; role restored via normal API')
    learner = await actors.loginGenerated(user.username, user.password)
    stage = 'branch directory'
    const branches = (await api(admin, 'Branches.List', {}, undefined, { status: 'ACTIVE', size: 100 })).data.items as { id: number; status: string }[]
    const other = branches.find(b => b.id !== original.data.branchId && b.status === 'ACTIVE')
    expect(other).toBeTruthy()
    stage = 'branch revocation'
    const branchTokens = await snapshot(learner)
    expect((await api(admin, 'Users.Update', { id: user.id }, { ...body, branchId: other!.id })).ok).toBe(true)
    expect(await rawMe(learner, branchTokens)).toBe('SESSION_REVOKED')
    expect((await api(admin, 'Users.Update', { id: user.id }, body)).ok).toBe(true)
    proof('AUTH-BRANCH', 'Own test account branch change rejects old access immediately; branch restored')
    learner = await actors.loginGenerated(user.username, user.password)
    stage = 'password revocation'
    const passwordTokens = await snapshot(learner)
    const password = 'T!' + crypto.randomBytes(18).toString('base64url') + '9a'
    expect((await api(admin, 'Users.Update', { id: user.id }, { ...body, password })).ok).toBe(true)
    user.password = password; save()
    expect(await rawMe(learner, passwordTokens)).toBe('SESSION_REVOKED')
    proof('AUTH-PASSWORD', 'Password reset of own generated test account revokes old access; replacement stored only in ignored private ledger')
    learner = await actors.loginGenerated(user.username, user.password)
    stage = 'single-use refresh'
    const result = await learner.evaluate(async () => {
      const { store } = await import(/* @vite-ignore */ String('/src/app/store.ts'))
      const { authTransport } = await import(/* @vite-ignore */ String('/src/services/apiClient.ts'))
      const token = store.getState().auth.refreshToken
      const next = await authTransport.post('/auth/refresh', { refreshToken: token })
      let duplicate = ''
      try { await authTransport.post('/auth/refresh', { refreshToken: token }) } catch (error) { const { normalizeApiError } = await import(/* @vite-ignore */ String('/src/services/apiError.ts')); duplicate = normalizeApiError(error).rule ?? '' }
      const me = await authTransport.get('/auth/me', { headers: { Authorization: 'Bearer ' + next.data.accessToken } })
      await authTransport.post('/auth/logout', { refreshToken: next.data.refreshToken }, { headers: { Authorization: 'Bearer ' + next.data.accessToken } })
      let revoked = ''
      try { await authTransport.post('/auth/refresh', { refreshToken: next.data.refreshToken }) } catch (error) { const { normalizeApiError } = await import(/* @vite-ignore */ String('/src/services/apiError.ts')); revoked = normalizeApiError(error).rule ?? '' }
      const afterLogout = await authTransport.get('/auth/me', { headers: { Authorization: 'Bearer ' + next.data.accessToken } })
      await new Promise(resolve => setTimeout(resolve, 31_000))
      let lateReuse = '', newAccessRefused = ''
      try { await authTransport.post('/auth/refresh', { refreshToken: token }) } catch (error) { const { normalizeApiError } = await import(/* @vite-ignore */ String('/src/services/apiError.ts')); lateReuse = normalizeApiError(error).rule ?? '' }
      try { await authTransport.get('/auth/me', { headers: { Authorization: 'Bearer ' + next.data.accessToken } }) } catch (error) { const { normalizeApiError } = await import(/* @vite-ignore */ String('/src/services/apiError.ts')); newAccessRefused = normalizeApiError(error).rule ?? '' }
      return { duplicate, revoked, lateReuse, newAccessRefused, meOk: me.status === 200, accessStillValid: afterLogout.status === 200 }
    })
    expect(result).toEqual({ duplicate: 'TOKEN_ALREADY_USED', revoked: 'TOKEN_REVOKED', lateReuse: 'TOKEN_REUSED', newAccessRefused: 'SESSION_REVOKED', meOk: true, accessStillValid: true })
    proof('AUTH-SINGLE-USE-LOGOUT', 'Refresh duplicate in grace401 TOKEN_ALREADY_USED; new access valid; logout refresh401 TOKEN_REVOKED while short-lived access remains valid')
    proof('AUTH-REUSE-AFTER-GRACE', 'After31seconds real elapsed time, reused rotated token401 TOKEN_REUSED; latest access401 SESSION_REVOKED; dedicated account only')
  } catch { state.cases['AUTH-FAILURE'] = { status: 'FAIL', assertion: stage }; save(); throw new Error('Sanitized dedicated auth regression at ' + stage) }
  finally { await actors.close() }
})

test('MERGE G-19 reset, wrong course, inactive/exempt and live notification reference', async ({ browser }, info) => {
  test.skip(process.env.E2E_ALLOW_BUSINESS_WRITES !== 'true', 'Authorized dedicated local test users only')
  test.setTimeout(150_000)
  const state: State = JSON.parse(fs.readFileSync(file, 'utf8')), old = JSON.parse(fs.readFileSync('e2e-private/final-flows-manifest.json', 'utf8'))
  const save = () => fs.writeFileSync(file, JSON.stringify(state, null, 2))
  const proof = (key: string, assertion: string, status = 'PASS_LIVE_API') => { state.cases[key] = { status, assertion }; save() }
  const actors = new Actors(browser, String(info.project.use.baseURL), 'e2e-private/merge-20261120-operations.json')
  let stage = 'owned identity'
  try {
    const qa = await actors.login('QUALITY_AUDITOR'), tm = await actors.login('TRAINING_MANAGER'), trainer = await actors.login('TRAINER'), admin = await actors.login('ADMIN')
    const user = state.users[0], learner = await actors.loginGenerated(user.username, user.password), who = await identity(learner)
    expect(who.id).toBe(user.id); expect((await api(qa, 'Notifications.PushConfig')).data.enabled).toBe(false)
    if (!state.ids.resetAction) {
      const made = await api(qa, 'BranchAudits.Create', {}, { branchId: who.branchId, recipeVersionId: old.ids.version, comment: state.runId + ' reset regression', retrainingRequired: true, employeeIds: [who.id], items: [{ criterion: state.runId + ' reset synthetic', passed: false, critical: false }] })
      expect(made.ok).toBe(true); state.ids.resetAction = Number(made.data.correctiveActionId); state.ids.resetAudit = Number(made.data.id); save()
    }
    const params = { id: state.ids.resetAction }
    stage = 'wrong course rejected'
    const other = JSON.parse(fs.readFileSync('e2e-private/training-20261118.json', 'utf8'))
    const rejected = await api(qa, 'CorrectiveActions.AssignRetraining', params, { courseId: other.course })
    expect(rejected.status).toBe(409); expect(rejected.rule).toBe('RETRAINING_COURSE_NOT_ALLOWED')
    const prior = await api(qa, 'CorrectiveActions.Get', params); expect((prior.data.obligations as { completed: boolean }[]).every(d => !d.completed)).toBe(true)
    proof('G19-E', 'Unrelated induction course rejected409 RETRAINING_COURSE_NOT_ALLOWED; earlier same-SOP certificates/cycles still do not complete new action')
    const assigned = await api(qa, 'CorrectiveActions.AssignRetraining', params, { courseId: old.ids.course }); expect(assigned.ok).toBe(true)
    const action = await api(qa, 'CorrectiveActions.Get', params), duty = (action.data.obligations as { enrollmentId: number }[])[0]
    state.ids.resetEnrollment = duty.enrollmentId; save()
    stage = 'lock current cycle with failed quiz'
    const initialCycle = await api(learner, 'Enrollments.Get', { id: duty.enrollmentId })
    if (initialCycle.data.state !== 'LOCKED') await readEveryLesson(learner, duty.enrollmentId)
    const questions = (await api(trainer, 'Courses.ListQuestions', { id: old.ids.course })).data as unknown as { id: number; correctOption: string; options: { key: string }[] }[]
    let locked = initialCycle.data.state === 'LOCKED'
    for (let i = 0; i < 20 && !locked; i++) {
      await readEveryLesson(learner, duty.enrollmentId)
      const attempt = await api(learner, 'Enrollments.AttemptQuiz', { id: duty.enrollmentId }, { answers: questions.map(q => ({ questionId: q.id, selectedOption: q.options.find(o => o.key !== q.correctOption)!.key })) })
      stage = 'quiz refusal=' + attempt.status + '/' + attempt.rule + ' state=' + attempt.data.enrollmentState
      expect(attempt.ok).toBe(true); expect(attempt.data.passed).toBe(false); locked = attempt.data.enrollmentState === 'LOCKED'
    }
    expect(locked).toBe(true)
    stage = 'reset current cycle'
    expect((await api(tm, 'Enrollments.Reset', { id: duty.enrollmentId })).ok).toBe(true)
    const reset = await api(learner, 'Enrollments.Get', { id: duty.enrollmentId }); expect(reset.data.state).toBe('ASSIGNED')
    const after = await api(qa, 'CorrectiveActions.Get', params); expect((after.data.obligations as { completed: boolean }[])[0].completed).toBe(false)
    const close = await api(qa, 'CorrectiveActions.Close', params, {}); expect(close.status).toBe(409); expect(close.rule).toBe('RETRAINING_INCOMPLETE')
    expect((await api(learner, 'Enrollments.Get', { id: state.ids.current0 })).data.state).toBe('PASSED')
    proof('G19-G', 'Failed current quiz to LOCKED then real reset ASSIGNED; old PASSED stays historical; current obligation false; close409')
    stage = 'notification reference live UI'
    const inbox = await api(learner, 'Notifications.Inbox', {}, undefined, { size: 100 })
    expect((inbox.data.items as { referenceType: string; referenceId: number }[]).some(n => n.referenceType === 'ENROLLMENT' && n.referenceId === duty.enrollmentId)).toBe(true)
    await learner.goto('/barista/notifications')
    await expect(learner.locator(`a[href="/barista/learning/${duty.enrollmentId}"]`).first()).toBeVisible()
    for (const width of [1440, 768, 390, 360]) {
      await learner.setViewportSize({ width, height: 1000 }); expect(await learner.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true)
      await captureEvidence(learner, { runId: 'MERGE_20261120', caseId: 'INBOX-LIVE', role: 'TRAINEE', routeTemplate: '/barista/notifications', scope: 'LIVE_UI', phase: 'after', result: 'PASS', assertion: 'Server reference links exact current cycle; four widths', masks: ['article p'] })
    }
    proof('NOTIFICATION-LIVE', 'Actual assignment/reset references point to current enrollment and live inbox internal link', 'PASS_LIVE_UI')
    const unread = Number((await api(learner, 'Notifications.UnreadCount')).data.count)
    const notice = (inbox.data.items as { id: number; read: boolean }[]).find(n => !n.read)!
    expect(notice).toBeTruthy(); expect((await api(learner, 'Notifications.MarkRead', { id: notice.id })).ok).toBe(true)
    expect(Number((await api(learner, 'Notifications.UnreadCount')).data.count)).toBe(unread - 1)
    stage = 'inactive dedicated account retains duty'
    expect((await api(admin, 'Users.Deactivate', { id: who.id })).ok).toBe(true)
    const skipped = await api(qa, 'CorrectiveActions.AssignRetraining', params, { courseId: old.ids.course }); expect(skipped.ok).toBe(true)
    expect((skipped.data.results as { reasonCode: string }[])[0].reasonCode).toBe('INACTIVE')
    expect((await api(qa, 'CorrectiveActions.Close', params, {})).rule).toBe('RETRAINING_INCOMPLETE')
    expect((await api(qa, 'CorrectiveActions.ExemptObligation', { ...params, employeeId: who.id }, { reason: ' ' })).status).toBe(400)
    const exempt = await api(qa, 'CorrectiveActions.ExemptObligation', { ...params, employeeId: who.id }, { reason: state.runId + ' dedicated synthetic learner retired after regression' })
    expect(exempt.ok).toBe(true); expect((exempt.data.obligations as { completed: boolean; status: string }[])[0]).toMatchObject({ completed: true, status: 'EXEMPTED' })
    expect((await api(qa, 'CorrectiveActions.Close', params, {})).ok).toBe(true)
    proof('G19-INACTIVE-EXEMPT', 'Inactive dedicated user stays obligated, skip does not complete; blank reason400; explicit exemption recorded then close succeeds')
    // The next authenticated request must reject the now inactive identity, without refreshing it.
    const denied = await api(learner, 'Auth.Me'); expect(denied.status).toBe(401); expect(denied.rule).toBe('ACCOUNT_INACTIVE')
    proof('AUTH-INACTIVE', 'Dedicated user deactivated by admin; next me401 ACCOUNT_INACTIVE; client clears invalid identity')
  } catch { proof('SECOND-FAILURE', 'Failed stage: ' + stage, 'FAIL'); throw new Error('Sanitized merge reset regression failed at ' + stage) }
  finally { await actors.close() }
})

test('MERGE empty impact commit, current pilot state and build schema identity', async ({ browser }, info) => {
  test.skip(process.env.E2E_ALLOW_BUSINESS_WRITES !== 'true', 'Local owned unused ingredient only')
  const state: State = JSON.parse(fs.readFileSync(file, 'utf8')), actors = new Actors(browser, String(info.project.use.baseURL), 'e2e-private/merge-20261120-operations.json')
  const save = () => fs.writeFileSync(file, JSON.stringify(state, null, 2))
  try {
    const rd = await actors.login('RD_MANAGER'), admin = await actors.login('ADMIN')
    if (!state.ids.emptyIngredient) {
      const ingredient = await api(admin, 'Ingredients.Create', {}, { ingredientCode: 'MD' + Date.now().toString(36).toUpperCase(), name: state.runId + ' unused impact', unit: 'g', shelfLifeHours: 1 })
      expect(ingredient.ok).toBe(true); state.ids.emptyIngredient = Number(ingredient.data.id); save()
    }
    const preview = await api(rd, 'ImpactAnalysis.Analyze', {}, { entityType: 'Ingredient', entityId: state.ids.emptyIngredient }); expect(preview.ok).toBe(true)
    const runId = String(preview.data.runId), params = { runId }
    state.cases['EMPTY-RUN-ID'] = { runId }; save()
    expect(preview.data.affected).toMatchObject({ courses: [], certificates: [], liveBranches: [] })
    expect((await api(rd, 'ImpactAnalysis.Get', params)).data.committed).toBe(false)
    expect((await api(rd, 'ImpactAnalysis.Commit', params)).data.committed).toBe(true)
    const repeat = await api(rd, 'ImpactAnalysis.Commit', params); expect(repeat.status).toBe(409); expect(repeat.rule).toBe('IMPACT_ALREADY_COMMITTED')
    await rd.goto('/rd-manager/impact/' + runId); await expect(rd.getByText('Đã áp dụng. Không thể gửi áp dụng lần nữa.', { exact: true })).toBeVisible()
    state.cases['IMPACT-EMPTY-COMMITTED'] = { status: 'PASS_LIVE_UI', assertion: 'Fresh unused ingredient empty preview persists, commits200, repeat409 IMPACT_ALREADY_COMMITTED, UI blocks repeat', runId }
    const old = JSON.parse(fs.readFileSync('e2e-private/final-flows-manifest.json', 'utf8'))
    const pilot = await api(rd, 'Pilots.Get', { id: old.ids.pilot }), evaluation = await api(rd, 'Pilots.Evaluation', { id: old.ids.pilot })
    expect(pilot.ok).toBe(true); expect(evaluation.ok).toBe(true); expect(pilot.data.state).toBe('ENDED')
    state.cases['PILOT-CURRENT'] = { status: 'PASS_LIVE_API', pilotId: old.ids.pilot, state: pilot.data.state, endDate: pilot.data.endDate, coverageComplete: evaluation.data.coverageComplete, overall: evaluation.data.overall, assertion: 'Read actual current state; no old wait-date blocker or new pilot decision' }; save()
  } finally { await actors.close() }
})

