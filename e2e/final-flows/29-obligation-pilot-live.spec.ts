import { test, expect } from '@playwright/test'
import fs from 'node:fs'
import process from 'node:process'
import { Actors, api, identity } from './harness.js'
const file = 'e2e-private/training-20261118.json'
test('TRAINING fresh G-19 obligation refuses a pre-action PASSED enrollment', async ({ browser }, info) => {
  test.skip(process.env.E2E_ALLOW_BUSINESS_WRITES !== 'true', 'Authorized local writes only')
  test.setTimeout(60_000)
  const actors = new Actors(browser, String(info.project.use.baseURL), 'e2e-private/training-20261118-operations.json')
  const s = JSON.parse(fs.readFileSync(file, 'utf8')), old = JSON.parse(fs.readFileSync('e2e-private/final-flows-manifest.json', 'utf8'))
  const save = () => fs.writeFileSync(file, JSON.stringify(s, null, 2))
  let stage = 'prerequisites'
  try {
    const qa = await actors.login('QUALITY_AUDITOR'), learner = await actors.login('TRAINEE')
    expect((await api(qa, 'Notifications.PushConfig')).data.enabled).toBe(false)
    const who = await identity(learner), prior = await api(learner, 'Enrollments.Get', { id: old.ids.enrollment })
    expect(prior.data.state).toBe('PASSED'); expect(prior.data.userId).toBe(who.id)
    expect((await api(qa, 'Recipes.Get', { id: old.ids.recipe })).data.recipeCode).toBe(old.runId)
    const certs = await api(learner, 'Certificates.Mine')
    const cert = (certs.data as unknown as { enrollmentId: number; issuedAt: string }[]).find(c => c.enrollmentId === old.ids.enrollment)!
    expect(cert).toBeTruthy()
    if (!s.ids.freshAction) {
      stage = 'fresh audit'
      const audit = await api(qa, 'BranchAudits.Create', {}, { branchId: who.branchId, recipeVersionId: old.ids.version, comment: 'TRAINING_20261118 synthetic obligation regression', retrainingRequired: true, employeeIds: [who.id], items: [{ criterion: 'TRAINING_20261118 synthetic observation', expected: 'Synthetic pass', actual: 'Synthetic fail', passed: false, critical: false }] })
      expect(audit.ok).toBe(true); s.ids.freshAudit = Number(audit.data.id); s.ids.freshAction = Number(audit.data.correctiveActionId); save()
    }
    const action = await api(qa, 'CorrectiveActions.Get', { id: s.ids.freshAction }); expect(action.data.retrainingRequired).toBe(true)
    expect(Date.parse(cert.issuedAt)).toBeLessThan(Date.parse(String(action.data.createdAt)))
    if (action.data.status === 'CLOSED') { stage = 'known premature close observed on this run fresh action'; expect(s.cases['FRESH-G19']?.status, 'Fresh run already observed premature close; retain genuine failure').not.toBe('FAIL'); return }
    stage = 'retrain and close'
    const assigned = await api(qa, 'CorrectiveActions.AssignRetraining', { id: s.ids.freshAction }, { courseId: old.ids.course }); expect(assigned.ok).toBe(true); expect(assigned.data.enrollmentIds).toEqual([])
    const closed = await api(qa, 'CorrectiveActions.Close', { id: s.ids.freshAction }, { note: 'TRAINING_20261118 premature-close regression; pre-action pass must not satisfy new obligation' })
    const after = await api(qa, 'CorrectiveActions.Get', { id: s.ids.freshAction })
    const correct = closed.status === 409 && closed.rule === 'RETRAINING_INCOMPLETE' && after.data.status !== 'CLOSED'
    s.cases['FRESH-G19'] = { status: correct ? 'PASS_LIVE_API' : 'FAIL', audit: s.ids.freshAudit, action: s.ids.freshAction, closeStatus: closed.status, rule: closed.rule, persistedStatus: after.data.status, newEnrollments: assigned.data.enrollmentIds, issuedBeforeAction: true }; save()
    expect(correct, 'New obligation must refuse close until a new learning obligation is satisfied').toBe(true)
  } catch { throw new Error('Sanitized fresh G-19 check failed at ' + stage + '; persisted evidence retained') }
  finally { await actors.close() }
})

test('TRAINING actual expired pilot and current period evaluation', async ({ browser }, info) => {
  const actors = new Actors(browser, String(info.project.use.baseURL), 'e2e-private/training-20261118-operations.json')
  try {
    const s = JSON.parse(fs.readFileSync(file, 'utf8')), old = JSON.parse(fs.readFileSync('e2e-private/final-flows-manifest.json', 'utf8'))
    const page = await actors.login('RD_MANAGER')
    const pilot = await api(page, 'Pilots.Get', { id: old.ids.pilot }); expect(pilot.ok).toBe(true); expect(pilot.data.recipeVersionId).toBe(old.ids.version)
    const evaluation = await api(page, 'Pilots.Evaluation', { id: old.ids.pilot }); expect(evaluation.ok).toBe(true)
    s.cases['PILOT-CURRENT'] = { status: 'PASS_LIVE_API', observedDate: new Date().toISOString(), pilot: old.ids.pilot, state: pilot.data.state, startDate: pilot.data.startDate, endDate: pilot.data.endDate, evaluation: Object.fromEntries(Object.entries(evaluation.data).filter(([k]) => ['overall','coverageComplete','expectedDays','tradingDays','verdict'].includes(k))), limitation: 'Read/evaluation only; final decision not claimed' }
    fs.writeFileSync(file, JSON.stringify(s, null, 2))
  } finally { await actors.close() }
})
