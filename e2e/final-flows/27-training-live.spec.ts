import { test, expect } from '@playwright/test'
import fs from 'node:fs'
import crypto from 'node:crypto'
import process from 'node:process'
import ts from 'typescript'
import { Actors, api, identity, upload } from './harness.js'
import { readEveryLesson } from './owned-course.js'
import { captureEvidence } from '../helpers/evidence.js'

const runId = 'TRAINING_20261118', file = 'e2e-private/training-20261118.json'
type State = { course: number; lesson: number; ids?: Record<string, number>; cases: Record<string, unknown> }
const load = (): State => JSON.parse(fs.readFileSync(file, 'utf8'))
const persist = (s: State) => fs.writeFileSync(file, JSON.stringify(s, null, 2))

test('TRAINING bulk three named learners, dedup, role denial and persisted UI outcomes', async ({ browser }, info) => {
  test.skip(process.env.E2E_ALLOW_BUSINESS_WRITES !== 'true', 'Local authorized writes only')
  test.setTimeout(180_000)
  const s = load(); s.ids ??= {}; const ids = s.ids
  const actors = new Actors(browser, String(info.project.use.baseURL), 'e2e-private/training-20261118-operations.json')
  let stage = 'channel safeguards'
  const proof = (key: string, assertion: string, status = 'PASS_LIVE_API') => { s.cases[key] = { status, assertion }; persist(s) }
  try {
    let email: Record<string, unknown> = {}
    for (const name of ['appsettings.json', 'appsettings.Development.json', 'appsettings.Local.json']) {
      const path = '../backend/src/BrewForge.Api/' + name
      if (fs.existsSync(path)) email = { ...email, ...(ts.parseConfigFileTextToJson(path, fs.readFileSync(path, 'utf8')).config?.Email ?? {}) }
    }
    expect(Boolean(email.From && (email.Host || email.PickupDirectory))).toBe(false)
    expect(Object.keys(process.env).some(key => /^(Email|Push)__/.test(key))).toBe(false)
    const admin = await actors.login('ADMIN'), trainer = await actors.login('TRAINER'), tm = await actors.login('TRAINING_MANAGER'), rd = await actors.login('RD_MANAGER')
    expect((await api(trainer, 'Notifications.PushConfig')).data.enabled).toBe(false)
    const who = await identity(trainer); expect(who.branchId).toBeGreaterThan(0); ids.branch = who.branchId!
    stage = 'owned users'
    for (let i = 1; i <= 3; i++) {
      const username = 'training261118_u' + i
      if (!ids['user' + i]) {
        const result = await api(admin, 'Users.Create', {}, { username, fullName: runId + ' synthetic learner ' + i, email: username + '@example.invalid', password: 'T!' + crypto.randomBytes(18).toString('base64url') + '9a', role: 'TRAINEE', branchId: ids.branch })
        expect(result.ok).toBe(true); ids['user' + i] = Number(result.data.id); persist(s)
      }
      const user = await api(admin, 'Users.Get', { id: ids['user' + i] }); expect(user.data.username).toBe(username); expect(user.data.branchId).toBe(ids.branch)
    }
    stage = 'lesson URL save UI'
    let course = await api(trainer, 'Courses.Get', { id: s.course }); expect(course.data.title).toBe(runId + ' media and bulk')
    const mediaUrl = String(info.project.use.baseURL) + '/e2e/fixtures/technical-training.webm'
    if (course.data.state === 'DRAFT') {
      await trainer.goto('/trainer/courses/' + s.course + '?section=content')
      await trainer.locator('.lesson-card').filter({ hasText: runId + ' synthetic lesson' }).getByRole('button', { name: 'Chỉnh sửa', exact: true }).click()
      await trainer.locator('#mediaUrl').fill(mediaUrl)
      const saved = trainer.waitForResponse(r => r.request().method() === 'PUT' && new URL(r.url()).pathname.endsWith('/lessons/' + s.lesson))
      await trainer.getByRole('dialog').locator('button[type=submit]').click(); expect((await saved).status()).toBe(200)
      await trainer.getByRole('dialog').locator('footer').getByRole('button', { name: 'Đóng', exact: true }).click()
      await trainer.reload(); await trainer.locator('.lesson-card').filter({ hasText: runId + ' synthetic lesson' }).locator('video').evaluate(async node => { const video = node as HTMLVideoElement; await video.play(); video.pause(); video.currentTime = 1 })
      proof('LESSON-VIDEO-SAVED', 'Instructor URL saved via real PUT; F5 video decodes/play/pause/seek; synthetic public local media only', 'PASS_LIVE_UI')
      course = await api(trainer, 'Courses.Get', { id: s.course })
      const questions = await api(trainer, 'Courses.ListQuestions', { id: s.course })
      for (const module of course.data.modules as { id: number; lessons: { id: number }[] }[]) {
        expect((await api(trainer, 'CourseModules.Update', { id: module.id }, { durationMinutes: 1 })).ok).toBe(true)
        if (!module.lessons.length) expect((await api(trainer, 'CourseModules.AddLesson', { id: module.id }, { title: runId + ' technical lesson', content: 'Synthetic technical test. Clean the work surface.' })).ok).toBe(true)
        if (!(questions.data as unknown as { courseModuleId: number }[]).some(q => q.courseModuleId === module.id)) expect((await api(trainer, 'Courses.AddQuestion', { id: s.course }, { courseModuleId: module.id, questionText: 'What should be cleaned?', options: [{ key: 'A', text: 'Work surface' }, { key: 'B', text: 'Nothing' }], correctOption: 'A' })).ok).toBe(true)
      }
      expect((await api(trainer, 'Courses.Submit', { id: s.course })).ok).toBe(true)
    }
    course = await api(trainer, 'Courses.Get', { id: s.course })
    if (course.data.state === 'PENDING_APPROVAL') expect((await api(rd, 'Courses.Approve', { id: s.course })).ok).toBe(true)
    expect((await api(trainer, 'Courses.Get', { id: s.course })).data.state).toBe('PUBLISHED')
    stage = 'bulk checkbox UI'
    await tm.goto('/training-manager/assignments'); await tm.getByRole('button', { name: 'Thêm mới', exact: true }).click()
    await tm.getByRole('dialog').getByLabel('Khóa học', { exact: true }).selectOption(String(s.course))
    await tm.getByRole('dialog').getByLabel('Chi nhánh', { exact: true }).selectOption(String(ids.branch))
    const picker = tm.locator('[data-field="employeeIds"]')
    for (let i = 1; i <= 3; i++) {
      await picker.getByPlaceholder('Tìm tên hoặc tên đăng nhập…').fill('training261118_u' + i)
      stage = 'bulk search selection ' + i
      const check = picker.getByRole('checkbox', { name: new RegExp('synthetic learner ' + i) })
      await expect(check).toBeVisible(); await check.check()
      await expect(picker.getByText('Đã chọn ' + i + ' người', { exact: false })).toBeVisible()
    }
    stage = 'bulk empty search retains selection'
    await picker.getByPlaceholder('Tìm tên hoặc tên đăng nhập…').fill('no-such-owned-person'); await expect(picker.getByRole('checkbox')).toHaveCount(0)
    await expect(picker.getByText('Đã chọn 3 người', { exact: false })).toBeVisible()
    stage = 'bulk screenshot'
    await captureEvidence(tm, { runId, caseId: 'BULK-THREE', role: 'TRAINING_MANAGER', routeTemplate: '/training-manager/assignments', phase: 'retest', scope: 'LIVE_UI', result: 'PASS', assertion: 'Three selected across separate searches; no filtered-match selects whole branch', masks: ['[data-private-person]'] })
    stage = 'bulk submit'
    tm.once('dialog', dialog => dialog.accept())
    let submissions = 0
    const countSubmission = (request: import('@playwright/test').Request) => { if (request.method() === 'POST' && new URL(request.url()).pathname === '/api/v1/assignments') submissions++ }
    tm.on('request', countSubmission)
    const assigned = tm.waitForResponse(r => r.request().method() === 'POST' && new URL(r.url()).pathname === '/api/v1/assignments')
    await tm.getByRole('dialog').locator('button[type=submit]').evaluate(element => { const button = element as HTMLButtonElement; button.click(); button.click() })
    await captureEvidence(tm, { runId, caseId: 'BULK-SUBMIT', role: 'TRAINING_MANAGER', routeTemplate: '/training-manager/assignments', phase: 'retest', scope: 'LIVE_UI', result: 'PASS', assertion: 'Submission diagnostics; outcome separately asserted', masks: ['[data-private-person]'] })
    const response = await assigned; stage = 'bulk POST status ' + response.status(); expect(response.status()).toBe(201)
    expect(submissions).toBe(1); tm.off('request', countSubmission)
    const result = await response.json(); expect(result.enrollmentIds.length + result.alreadyEnrolled.length).toBe(3); expect(result.skipped).toHaveLength(0)
    proof('BULK-THREE', 'Three owned active learners selected via separate searches, one real bulk POST, exact three outcomes', 'PASS_LIVE_UI')
    const payload = { courseId: s.course, branchId: ids.branch, employeeIds: [ids.user1, ids.user2, ids.user3], allTrainees: false }
    const repeat = await api(tm, 'Assignments.Assign', {}, payload); expect(repeat.data.enrollmentIds).toEqual([]); expect((repeat.data.alreadyEnrolled as number[]).sort()).toEqual(payload.employeeIds.sort())
    await tm.reload()
    const read = await api(tm, 'Assignments.List', {}, undefined, { courseId: s.course, branchId: ids.branch, size: 100 })
    const rows = (read.data.items as { userId: number; enrollmentId: number }[]).filter(r => payload.employeeIds.includes(r.userId)); expect(rows).toHaveLength(3)
    proof('BULK-DEDUP-F5', 'Repeat returns no new enrollments and exact existing user IDs; F5/list confirms one persisted enrollment each')
    const empty = await api(tm, 'Assignments.Assign', {}, { ...payload, employeeIds: [] }); expect(empty.status).toBe(400)
    const denied = await api(admin, 'Assignments.Assign', {}, payload); expect(denied.status).toBe(403)
    const after = await api(tm, 'Assignments.List', {}, undefined, { courseId: s.course, branchId: ids.branch, size: 100 }); expect((after.data.items as { userId: number }[]).filter(r => payload.employeeIds.includes(r.userId))).toHaveLength(3)
    proof('BULK-EMPTY-WRONG-ROLE', 'Empty named selection400; authenticated ADMIN403; persisted roster unchanged')
  } catch { s.cases.failure = { status: 'FAIL', stage }; persist(s); throw new Error('Sanitized TRAINING live failure at ' + stage) }
  finally { await actors.close() }
})

test('TRAINING trainer own learning, independent practical and exact SOP teaching eligibility', async ({ browser }, info) => {
  test.skip(process.env.E2E_ALLOW_BUSINESS_WRITES !== 'true', 'Local authorized writes only')
  test.setTimeout(240_000)
  const s = load(); s.ids ??= {}; const ids = s.ids
  const actors = new Actors(browser, String(info.project.use.baseURL), 'e2e-private/training-20261118-operations.json')
  let stage = 'login'
  const proof = (key: string, assertion: string, status = 'PASS_LIVE_API') => { s.cases[key] = { status, assertion }; persist(s) }
  try {
    const learner = await actors.login('TRAINER'), tm = await actors.login('TRAINING_MANAGER'), admin = await actors.login('ADMIN')
    const who = await identity(learner)
    const username = 'training261118_instructor_b', password = 'T!' + crypto.randomBytes(18).toString('base64url') + '9a'
    const userBody = { username, fullName: runId + ' synthetic instructor B', email: username + '@example.invalid', password, role: 'TRAINER', branchId: who.branchId }
    if (!ids.instructorB) { const user = await api(admin, 'Users.Create', {}, userBody); expect(user.ok).toBe(true); ids.instructorB = Number(user.data.id); persist(s) }
    else { const owned = await api(admin, 'Users.Get', { id: ids.instructorB }); expect(owned.data.username).toBe(username); expect((await api(admin, 'Users.Update', { id: ids.instructorB }, { ...userBody, status: 'ACTIVE' })).ok).toBe(true) }
    const evaluator = await actors.loginGenerated(username, password, '/trainer/dashboard')
    const train = async (courseId: number, type: string) => {
      stage = type + ' assignment'
      const assigned = await api(tm, 'Assignments.Assign', {}, { courseId, branchId: who.branchId, employeeIds: [who.id], allTrainees: false }); expect(assigned.ok).toBe(true)
      const mine = await api(learner, 'Enrollments.Mine'); const enrollment = (mine.data as unknown as { id: number; courseId: number; state: string }[]).find(e => e.courseId === courseId)!; expect(enrollment).toBeTruthy()
      ids['trainer_' + type] = enrollment.id; persist(s)
      if (enrollment.state === 'PASSED') {
        const certificates = await api(learner, 'Certificates.Mine')
        const certificate = (certificates.data as unknown as { enrollmentId: number; status: string; assessedById: number }[]).find(c => c.enrollmentId === enrollment.id)
        expect(certificate?.status).toBe('VALID'); expect(certificate?.assessedById).toBe(ids.instructorB)
        proof('TRAINER-CERT-' + type, 'Run-owned enrollment readback PASSED with VALID certificate assessed by independent trainer B; resume does not reassess')
        return
      }
      stage = type + ' lesson video UI'
      await learner.goto('/trainer/learning/' + enrollment.id)
      if (type === 'INDUCTION' && !s.cases['TRAINER-VIDEO-NO-AUTO-COMPLETE']) {
        const video = learner.locator('video').first(); await expect(video).toBeVisible(); await video.evaluate(async node => { const v = node as HTMLVideoElement; await v.play(); v.pause(); v.currentTime = 1 })
        const modules = await api(learner, 'Enrollments.Modules', { id: enrollment.id }); expect((modules.data as unknown as { readLessonIds: number[] }[]).flatMap(m => m.readLessonIds)).toHaveLength(0)
        proof('TRAINER-VIDEO-NO-AUTO-COMPLETE', 'Trainer learner plays synthetic lesson video; load/play does not mark any lesson read', 'PASS_LIVE_UI')
      }
      await readEveryLesson(learner, enrollment.id)
      const attempts = await api(learner, 'Enrollments.QuizAttempts', { id: enrollment.id })
      if (!(attempts.data as unknown as { passed: boolean }[]).some(a => a.passed)) {
        await learner.goto('/trainer/learning/' + enrollment.id + '/quiz')
      await expect(learner.locator('input[type=radio][value=A]').first()).toBeVisible()
      for (const radio of await learner.locator('input[type=radio][value=A]').all()) await radio.check()
        const response = learner.waitForResponse(r => r.request().method() === 'POST' && r.url().endsWith('/quiz-attempts'))
        await learner.getByRole('button', { name: 'Nộp bài kiểm tra', exact: true }).click(); expect((await response).status()).toBe(200)
      }
      stage = type + ' independent assessment'
      const self = await upload(learner, 'Enrollments.UploadPracticalVideo', { id: enrollment.id }, 'e2e/fixtures/technical-training.webm'); stage = type + ' self upload ' + self.status + ' ' + self.rule; expect(self.status).toBe(403); expect(self.rule).toBe('BR-14')
      const course = await api(evaluator, 'Courses.Get', { id: courseId })
      const uploaded = await upload(evaluator, 'Enrollments.UploadPracticalVideo', { id: enrollment.id }, 'e2e/fixtures/technical-training.webm'); stage = type + ' B upload ' + uploaded.status + ' ' + uploaded.rule; expect(uploaded.ok).toBe(true)
      const bound = !!course.data.recipeVersionId
      const items = (course.data.practicalChecklist as { recipeStepId: number; lessonId: number }[]).map(item => ({ recipeStepId: bound ? item.recipeStepId : null, lessonId: bound ? null : item.lessonId, passed: true, note: 'Synthetic technical test only; not human competency evidence' }))
      const selfEvaluate = await api(learner, 'Enrollments.EvaluatePractical', { id: enrollment.id }, { practicalVideoId: uploaded.data.id, items }); stage = type + ' self evaluate ' + selfEvaluate.status + ' ' + selfEvaluate.rule; expect(selfEvaluate.status).toBe(403); expect(selfEvaluate.rule).toBe('BR-14')
      const result = await api(evaluator, 'Enrollments.EvaluatePractical', { id: enrollment.id }, { practicalVideoId: uploaded.data.id, items }); stage = type + ' B evaluate ' + result.status + ' ' + result.rule + ' state=' + result.data.enrollmentState; expect(result.ok).toBe(true); expect(result.data.enrollmentState).toBe('PASSED')
      const certs = await api(learner, 'Certificates.Mine'); const cert = (certs.data as unknown as { enrollmentId: number; status: string; assessedById: number; recipeVersionId: number | null }[]).find(c => c.enrollmentId === enrollment.id)!; expect(cert.status).toBe('VALID'); expect(cert.assessedById).toBe(ids.instructorB); expect(cert.recipeVersionId ?? null).toBe(course.data.recipeVersionId ?? null)
      proof('TRAINER-CERT-' + type, 'TM named assignment; TRAINER own lesson/quiz UI; own upload/evaluate403 BR-14; B uploads/evaluates; real VALID certificate with correct assessor/SOP')
    }
    stage = 'product prerequisite graph'
    const path = await api(tm, 'LearningPath.Get', { userId: who.id }); expect(path.ok).toBe(true)
    const stages = path.data.stages as { courseType: string; prerequisiteType: string | null }[]
    const product = stages.find(s => s.courseType === 'PRODUCT')
    if (product?.prerequisiteType === 'INDUCTION') { proof('TRAINER-PRODUCT', 'Server requires INDUCTION for PRODUCT: business policy conflict; no prerequisite workaround', 'FAIL_BE'); throw new Error('PRODUCT policy conflict') }
    if (product?.prerequisiteType) { proof('TRAINER-PRODUCT', 'Additional prerequisite required: ' + product.prerequisiteType, 'BLOCKED_DATA'); return }
    const old = JSON.parse(fs.readFileSync('e2e-private/final-flows-manifest.json', 'utf8'))
    const course = await api(evaluator, 'Courses.Get', { id: old.ids.course }); expect(course.data.recipeVersionId).toBe(old.ids.version); expect(course.data.title).toBe(old.runId + ' training')
    await train(old.ids.course, 'PRODUCT')
    // Independent INDUCTION coverage follows PRODUCT, never preparation for it.
    await train(s.course, 'INDUCTION')
    stage = 'TRAINER assigns named TRAINER'
    const trainerAssigned = await api(learner, 'Assignments.Assign', {}, { courseId: s.course, branchId: who.branchId, employeeIds: [who.id], allTrainees: false })
    expect(trainerAssigned.ok).toBe(true); expect(trainerAssigned.data.enrollmentIds).toEqual([]); expect(trainerAssigned.data.alreadyEnrolled).toEqual([who.id])
    proof('TRAINER-ASSIGN-TRAINER', 'Authenticated TRAINER also assigns named TRAINER through real operation; repeat returns existing user without duplicate')
    stage = 'exact SOP trainer lookup'
    const eligible = await api(tm, 'Courses.EligibleTrainers', { id: old.ids.course }, undefined, { branchId: who.branchId, ids: who.id, size: 100 })
    const rows = eligible.data.items as { id: number; eligible: boolean }[]; expect(rows.find(r => r.id === who.id)?.eligible).toBe(true)
    proof('TRAINER-EXACT-SOP-ELIGIBILITY', 'After PRODUCT certification, live bound-course trainer directory marks trainer A eligible; no INDUCTION substitution')
    stage = 'bound SOP class session'
    const day = new Date(Date.now() + 86400_000).toISOString().slice(0, 10)
    if (!ids.boundClass) {
      const made = await api(learner, 'TrainingClasses.Create', {}, { courseId: old.ids.course, branchId: who.branchId, name: runId + ' certified trainer class', startDate: day, endDate: day }); expect(made.ok).toBe(true); ids.boundClass = Number(made.data.id); persist(s)
    }
    const classData = await api(learner, 'TrainingClasses.Get', { id: ids.boundClass }); expect(classData.data.name).toBe(runId + ' certified trainer class')
    const session = { sessionNo: 1, scheduledDate: day, startTime: '09:00', durationMinutes: 30, location: runId + ' technical room', trainerId: who.id, moduleIds: (course.data.modules as { id: number }[]).map(m => m.id) }
    if (!ids.boundSession) { const made = await api(learner, 'TrainingClasses.AddSession', { id: ids.boundClass }, session); expect(made.ok).toBe(true); ids.boundSession = Number(made.data.id); persist(s) }
    const rejected = await api(learner, 'TrainingClasses.AddSession', { id: ids.boundClass }, { ...session, sessionNo: 2, trainerId: ids.instructorB }); expect(rejected.status).toBe(409); expect(rejected.rule).toBe('BR-34')
    const refreshed = await api(learner, 'TrainingClasses.Get', { id: ids.boundClass }); expect((refreshed.data.sessions as { id: number }[])).toHaveLength(1)
    proof('TRAINER-BOUND-SESSION', 'Certified A is persisted as bound-SOP session instructor; uncertified B409 BR-34 and no extra session. B can assess direct enrollment without this teaching certificate gate.')
  } catch { s.cases.trainerFailure = { status: 'FAIL', stage }; persist(s); throw new Error('Sanitized TRAINER workflow failure at ' + stage) }
  finally { await actors.close() }
})
