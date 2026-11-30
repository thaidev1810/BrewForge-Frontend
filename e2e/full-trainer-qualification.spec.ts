import { test, expect, type Page, type APIRequestContext } from '@playwright/test'
import fs from 'node:fs'
import { Actors, api, call, dir, password, tag, submit } from './inventory54.helpers.js'
import type { QualificationRoundView, QualificationCandidateView } from '../src/services/backend/contracts.js'

type Candidate = { username: string; userId: number; candidateId?: number; enrollmentId?: number }
type Flow = { candidates: Candidate[]; roundId?: number; sessionId?: number; workshopSessions: number[]; certificateId?: number }
const root = '/trainer-qualifications', videoPath = '../backend/tests/BrewForge.Api.Tests/Fixtures/synthetic-practical.mp4'
test.use({ actionTimeout: 15000 })
const local = (ms: number) => new Date(ms + 7 * 3600000).toISOString().slice(0, 16)
async function press(page: Page, path: string, name: string, status = 200, scope = page.locator('main')) {
  const pending = page.waitForResponse(r => r.url() === api + path && r.request().method() === 'POST')
  await scope.getByRole('button', { name, exact: true }).click()
  const response = await pending
  expect(response.status(), await response.text()).toBe(status)
  return status === 204 ? null : response.json()
}
async function study(page: Page, request: APIRequestContext, person: Candidate, prefix: string) {
  const id = person.enrollmentId!
  const modules = await call(request, person.username, `/enrollments/${id}/modules`)
  for (const row of modules) for (const lesson of row.module.lessons) {
    if (row.readLessonIds.includes(lesson.id)) continue
    await page.goto(`${prefix}/learning/${id}?lesson=${lesson.id}`)
    await press(page, `/enrollments/${id}/lessons/${lesson.id}/complete`, 'Đánh dấu hoàn thành bài')
  }
  if (!(await call(request, person.username, `/enrollments/${id}/quiz-attempts`)).some((a: { passed: boolean }) => a.passed)) {
    await page.goto(`${prefix}/learning/${id}/quiz`)
    await expect(page.locator('input[type=radio][value=A]').first()).toBeVisible()
    for (const choice of await page.locator('input[type=radio][value=A]').all()) await choice.check()
    const result = await press(page, `/enrollments/${id}/quiz-attempts`, 'Nộp bài kiểm tra')
    expect(result.passed).toBe(true)
  }
}

test('approved new SOP qualification: three independent candidates and scoped expert', async ({ browser, request }) => {
  test.skip(process.env.E2E_FULL_UI !== 'true', 'Dedicated owned full-run database only')
  test.setTimeout(900_000)
  const main = JSON.parse(fs.readFileSync(dir + '/main-flow.json', 'utf8'))
  const file = dir + '/qualification-flow.json'
  const flow: Flow = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : { candidates: [], workshopSessions: [] }
  const save = () => fs.writeFileSync(file, JSON.stringify(flow, null, 2))
  const actors = new Actors(browser)
  try {
    const tm = await actors.page('trainingmgr'), rd = await actors.page('rdmanager'), expert = await actors.page('rdspec')
    while (flow.candidates.length < 3) {
      const username = 'qual' + Date.now().toString(36) + flow.candidates.length
      const user = await call(request, 'admin', '/users', 'POST', { username, password, email: username + '@example.invalid', fullName: tag() + ' QUAL ' + flow.candidates.length, role: 'TRAINER', branchId: 1 }, 201)
      flow.candidates.push({ username, userId: user.id }); save()
    }
    await tm.goto('/training-manager/trainer-qualifications')
    if (!flow.roundId) {
      await tm.getByLabel('Tên đợt', { exact: true }).fill(tag() + ' NEW SOP QUALIFICATION')
      await tm.getByLabel('Khóa PRODUCT và SOP đã phát hành').selectOption(String(main.courseId))
      for (let index = 0; index < 3; index++) await tm.getByRole('group', { name: 'Chọn ứng viên giảng viên' }).getByRole('checkbox', { name: tag() + ' QUAL ' + index, exact: true }).check()
      const created = await press(tm, root, 'Tạo đợt và giao khóa học')
      flow.roundId = created.id; save()
    }
    const id = flow.roundId!, route = (prefix: string) => `${prefix}/trainer-qualifications?round=${id}`
    let view = await call(request, 'trainingmgr', root + '/' + id) as QualificationRoundView
    for (const p of flow.candidates) { const c = view.candidates.find(c => c.candidate.userId === p.userId)!; p.candidateId = c.candidate.id; p.enrollmentId = c.candidate.enrollmentId }
    save()
    const options = await call(request, 'rdmanager', root + '/options'), expertId = options.experts.find((p: { name: string; role: string }) => p.role === 'RD_SPECIALIST').id
    // The selected specialist is the seeded R&D author, without a learner SOP certificate.
    expect((await call(request, 'rdspec', '/auth/me')).id).toBe(expertId)
    const certificates = await call(request, 'rdspec', '/me/certificates', 'GET', undefined, 403)
    expect(certificates).toBeTruthy()
    if (view.round.state !== 'APPROVED') {
      await call(request, 'trainingmgr', root + '/' + id + '/approve', 'POST', { reason: 'Wrong approver', experts: [] }, 403)
      await call(request, 'rdmanager', root + '/' + id + '/approve', 'POST', { reason: 'No self approval', experts: [{ expertId: (await call(request, 'rdmanager', '/auth/me')).id, scope: 'BOTH', rationale: 'R&D author' }] }, 403)
      await rd.goto(route('/rd-manager'))
      await rd.getByLabel('Chuyên gia R&D', { exact: true }).selectOption(String(expertId))
      await rd.getByLabel('Căn cứ chuyên môn của chuyên gia').fill('Synthetic test expert developed and trialed this exact released SOP; appointment limited to this round and version.')
      await rd.getByLabel('Nhận xét duyệt nội dung và hai checklist').fill('Approved SOP performance steps and teaching demonstration/explanation/error correction criteria.')
      await press(rd, root + '/' + id + '/approve', 'Duyệt đợt và phân công')
    }
    await expert.goto(route('/rd-specialist'))
    // R&D role without an appointment grants no marking authority.
    await call(request, 'rdmanager', root + '/' + id + '/candidates/' + flow.candidates[0].candidateId + '/evaluations', 'POST', { part: 'PERFORMANCE', practicalVideoId: 0, marks: [], comment: 'Unassigned R&D manager', submissionKey: crypto.randomUUID() }, 403)
    for (const person of flow.candidates) {
      const page = await actors.page(person.username)
      await study(page, request, person, '/trainer')
      await call(request, person.username, root + '/' + id + '/candidates/' + person.candidateId + '/evaluations', 'POST', { part: 'PERFORMANCE', practicalVideoId: 0, marks: [], comment: 'Self marking', submissionKey: crypto.randomUUID() }, 403)
      const gate = await call(request, person.username, `/workshops/enrollments/${person.enrollmentId}/gate`)
      expect(gate.eligible).toBe(false)
    }
    view = await call(request, 'trainingmgr', root + '/' + id)
    if (!flow.sessionId) {
      await tm.goto(route('/training-manager'))
      await tm.getByLabel('Chuyên gia hướng dẫn buổi').selectOption(String(view.experts.find(a => a.expertId === expertId && !a.revokedAt)!.id))
      await tm.getByLabel('Địa điểm buổi hướng dẫn').fill('Owned synthetic expert demonstration room')
      await tm.getByLabel('Bắt đầu (giờ địa phương)').fill(local(Date.now() - 7200000))
      await tm.getByLabel('Kết thúc (giờ địa phương)').fill(local(Date.now() - 3600000))
      const session = await press(tm, root + '/' + id + '/sessions', 'Lưu buổi chuyên gia')
      flow.sessionId = session.id; save()
    }
    await expert.goto(route('/rd-specialist'))
    for (const person of flow.candidates) {
      let row = expert.getByTestId('qualification-candidate-' + person.candidateId)
      view = await call(request, 'trainingmgr', root + '/' + id)
      let c = view.candidates.find(c => c.candidate.id === person.candidateId)!
      if (!c.attended) {
        await row.getByLabel('Buổi để điểm danh').selectOption(String(flow.sessionId))
        await row.getByLabel('Căn cứ điểm danh').fill('Synthetic test attendance at expert demonstration; not real employee evidence.')
        await press(expert, root + '/' + id + '/sessions/' + flow.sessionId + '/candidates/' + person.candidateId + '/attendance', 'Lưu điểm danh ứng viên', 200, row)
      }
      await expert.reload(); row = expert.getByTestId('qualification-candidate-' + person.candidateId)
      c = (await call(request, 'trainingmgr', root + '/' + id)).candidates.find((c: QualificationCandidateView) => c.candidate.id === person.candidateId)
      if (!c.recordings.length) {
        await row.getByLabel('Video đánh giá ứng viên').setInputFiles(videoPath)
        await press(expert, root + '/' + id + '/candidates/' + person.candidateId + '/recordings', 'Tải video thẩm định', 200, row)
      }
      await expert.reload(); row = expert.getByTestId('qualification-candidate-' + person.candidateId)
      c = (await call(request, 'trainingmgr', root + '/' + id)).candidates.find((c: QualificationCandidateView) => c.candidate.id === person.candidateId)
      await row.getByRole('button', { name: new RegExp('Xem video #' + c.recordings[0].id + ':') }).click()
      const player = row.locator('video')
      await expect.poll(() => player.evaluate(v => (v as HTMLVideoElement).readyState)).toBeGreaterThanOrEqual(2)
      await player.evaluate(v => (v as HTMLVideoElement).play()); await expect.poll(() => player.evaluate(v => (v as HTMLVideoElement).currentTime)).toBeGreaterThan(0)
      for (const part of ['PERFORMANCE', 'TEACHING']) {
        if (c.evaluations.some(a => a.part === part)) continue
        const form = row.getByTestId('evaluation-' + part)
        await form.getByLabel('Video làm căn cứ').selectOption(String(c.recordings[0].id))
        const pass = part === 'PERFORMANCE' ? flow.candidates.indexOf(person) !== 2 : flow.candidates.indexOf(person) !== 1
        for (const checkbox of await form.getByRole('checkbox').all()) await checkbox.setChecked(pass)
        for (const note of await form.locator('input[type=text],input:not([type])').all()) await note.fill('Synthetic assessment criterion observation')
        await form.getByLabel('Nhận xét kết quả').fill('Synthetic integration fixture: ' + (pass ? 'passed' : 'needs further practice'))
        await press(expert, root + '/' + id + '/candidates/' + person.candidateId + '/evaluations', 'Lưu kết quả ' + (part === 'PERFORMANCE' ? 'thực hiện' : 'hướng dẫn'), 200, form)
        await expert.reload()
      }
    }
    view = await call(request, 'trainingmgr', root + '/' + id)
    const first = view.candidates.find(c => c.candidate.userId === flow.candidates[0].userId)!, second = view.candidates.find(c => c.candidate.userId === flow.candidates[1].userId)!, third = view.candidates.find(c => c.candidate.userId === flow.candidates[2].userId)!
    expect(first).toMatchObject({ performancePassed: true, teachingPassed: true, canTeach: true }); expect(first.certificateId).toBeGreaterThan(0)
    expect(second).toMatchObject({ performancePassed: true, teachingPassed: false, canTeach: false }); expect(second.certificateId).toBeGreaterThan(0)
    expect(third).toMatchObject({ performancePassed: false, teachingPassed: true, canTeach: false, certificateId: null })
    for (const c of view.candidates) { expect(c.evaluations).toHaveLength(2); expect(new Set(c.evaluations.map(a => a.practicalVideoId)).size).toBe(1) }
    const prior = first.evaluations[0]
    await call(request, 'rdspec', `${root}/${id}/candidates/${first.candidate.id}/evaluations`, 'POST', { part: prior.part, practicalVideoId: prior.practicalVideoId, marks: JSON.parse(prior.marksJson).map((m: { Item: string; Passed: boolean; Note: string }) => ({ item: m.Item, passed: m.Passed, note: m.Note })), comment: prior.comment, submissionKey: prior.submissionKey }, 409)
    // A certificate without teaching competence must fail the real workshop assignment endpoint.
    await call(request, 'trainingmgr', `/workshops/${main.sessions[0]}/assign`, 'POST', { trainerId: second.candidate.userId }, 409)
    const eligible = await call(request, 'trainingmgr', `/courses/${main.courseId}/eligible-trainers?size=100`)
    expect(eligible.items.find((p: { id: number }) => p.id === first.candidate.userId).eligible).toBe(true)
    expect(eligible.items.find((p: { id: number }) => p.id === second.candidate.userId).eligible).toBe(false)
    save()
    fs.writeFileSync(dir + '/qualification-three-candidates.json', JSON.stringify({ status: 'PASS', view, expertWithoutLearnerCertificate: true, selfApproval: 403, unassigned: 403, selfAssessment: 403, replay: 409, certificateOnlyCannotTeach: 409 }, null, 2))
    // The UI result persists across reload and each role sees the correct scoped page.
    await tm.goto(route('/training-manager')); await tm.reload()
    await expect(tm.getByTestId('qualification-candidate-' + first.candidate.id)).toContainText('Đủ năng lực dạy workshop')
    for (const width of [1440, 768, 390, 360]) { await tm.setViewportSize({ width, height: 1000 }); expect(await tm.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true) }
    fs.writeFileSync(dir + '/qualification-next-step.json', JSON.stringify({ roundId: id, courseId: main.courseId, versionId: main.versionId, trainer: flow.candidates[0], learner: main.learners[0], requirements: main.requirements, workshopSessions: flow.workshopSessions }, null, 2))
  } finally { await actors.close() }
})

test('the newly qualified trainer teaches the first ordinary workshops through practical and genuine certificate', async ({ browser, request }) => {
  test.skip(process.env.E2E_FULL_UI !== 'true', 'Dedicated owned full-run database only')
  test.setTimeout(300_000)
  const next = JSON.parse(fs.readFileSync(dir + '/qualification-next-step.json', 'utf8'))
  const main = JSON.parse(fs.readFileSync(dir + '/main-flow.json', 'utf8'))
  const flowFile = dir + '/qualification-flow.json', flow: Flow = JSON.parse(fs.readFileSync(flowFile, 'utf8'))
  const save = () => fs.writeFileSync(flowFile, JSON.stringify(flow, null, 2))
  const actors = new Actors(browser)
  try {
    const bm = await actors.page('branchmgr'), tm = await actors.page('trainingmgr'), trainer = await actors.page(next.trainer.username), learner = await actors.page(next.learner.username)
    if (flow.certificateId) { const cert = (await call(request, next.learner.username, '/me/certificates')).find((c: { id: number }) => c.id === flow.certificateId); expect(cert).toMatchObject({ status: 'VALID', recipeVersionId: main.versionId }); return }
    await study(learner, request, next.learner, '/barista')
    const before = await call(request, next.learner.username, `/workshops/enrollments/${next.learner.enrollmentId}/gate`)
    if (!flow.workshopSessions.length) expect(before.eligible).toBe(false)
    for (let index = 0; index < main.sessions.length; index++) {
      const sessionId = main.sessions[index]
      if (!flow.workshopSessions.includes(sessionId)) {
        await bm.goto('/store-manager/workshops?session=' + sessionId)
        await bm.getByText('Đổi lịch / máy phù hợp hoặc hủy buổi', { exact: true }).click()
        await bm.getByLabel('Giờ bắt đầu mới').fill(local(Date.now() - 18000000 + index * 3600000))
        await bm.getByLabel('Giờ kết thúc mới').fill(local(Date.now() - 16200000 + index * 3600000))
        const changed = bm.waitForResponse(r => r.url() === api + '/workshops/' + sessionId && r.request().method() === 'PUT')
        await bm.getByRole('button', { name: 'Lưu lịch mới, yêu cầu giảng viên nhận lại', exact: true }).click()
        expect((await changed).status()).toBe(200)
        await tm.goto('/training-manager/workshops?session=' + sessionId)
        await tm.getByLabel('Giảng viên đúng SOP và phạm vi', { exact: true }).selectOption(String(next.trainer.userId))
        await press(tm, `/workshops/${sessionId}/assign`, 'Phân công / đổi giảng viên', 204)
        await trainer.goto('/trainer/workshops?session=' + sessionId)
        await trainer.getByLabel('Lý do nhận / từ chối').fill('Qualified first trainer accepts the exact new SOP workshop.')
        await press(trainer, `/workshops/${sessionId}/reply`, 'Nhận buổi', 204)
        await trainer.reload()
        const requirements = await call(request, next.trainer.username, `/workshops/courses/${main.courseId}/requirements`)
        const requirement = requirements.find((r: { id: number }) => r.id === main.requirements[index])
        for (const person of main.learners) {
          const row = trainer.getByTestId('workshop-participant-' + person.enrollmentId)
          await row.getByLabel('Điểm danh', { exact: true }).selectOption('PRESENT')
          for (const skill of JSON.parse(requirement.criticalSkillsJson)) await row.getByRole('checkbox', { name: skill, exact: true }).check()
          await row.getByLabel('Lý do điểm danh / chỉnh sửa').fill('Synthetic first workshop: observed each required skill.')
          const pending = trainer.waitForResponse(r => r.url().endsWith(`/workshops/${sessionId}/participants/${person.enrollmentId}`) && r.request().method() === 'PUT')
          await row.getByRole('button', { name: 'Lưu điểm danh và kỹ năng', exact: true }).click()
          expect((await pending).status()).toBe(204)
        }
        flow.workshopSessions.push(sessionId); save()
      }
    }
    const after = await call(request, next.learner.username, `/workshops/enrollments/${next.learner.enrollmentId}/gate`)
    expect(after.eligible).toBe(true)
    expect(after.items).toHaveLength(main.requirements.length)
    await learner.goto(`/barista/learning/${next.learner.enrollmentId}/results`)
    const requestExam = learner.getByRole('button', { name: 'Đề nghị đăng ký thi thực hành', exact: true })
    if (await requestExam.count()) await press(learner, `/enrollments/${next.learner.enrollmentId}/requests`, 'Đề nghị đăng ký thi thực hành', 204)
    await trainer.goto('/trainer/assessment/' + next.learner.enrollmentId)
    const appointments = await call(request, next.trainer.username, `/enrollments/${next.learner.enrollmentId}/practical-schedules`)
    if (!appointments.some((s: { status: string }) => s.status === 'SCHEDULED')) {
      await trainer.getByRole('button', { name: 'Đặt lịch', exact: true }).click()
      const dialog = trainer.getByRole('dialog')
      await dialog.locator('#scheduledAt').fill(local(Date.now() + 3600000))
      await dialog.locator('#location').fill('First ordinary learner practical after qualified trainer workshop')
      await submit(trainer, `/enrollments/${next.learner.enrollmentId}/practical-schedules`, 201)
    }
    await trainer.reload()
    await trainer.getByRole('button', { name: 'Tải MP4 / MOV / WEBM', exact: true }).click()
    await trainer.getByRole('dialog').locator('#upload-file').setInputFiles(videoPath)
    const video = await submit(trainer, `/enrollments/${next.learner.enrollmentId}/practical-videos`, 201)
    await trainer.reload()
    await trainer.getByRole('button', { name: 'Tải & xem bản ghi', exact: true }).last().click()
    const player = trainer.locator('video').last()
    await expect.poll(() => player.evaluate(v => (v as HTMLVideoElement).readyState)).toBeGreaterThanOrEqual(2)
    await player.evaluate(v => (v as HTMLVideoElement).play()); await expect.poll(() => player.evaluate(v => (v as HTMLVideoElement).currentTime)).toBeGreaterThan(0)
    await trainer.locator('#evaluation-video').selectOption(String(video.id))
    await trainer.getByRole('button', { name: 'Đánh giá thực hành', exact: true }).click()
    const evaluation = trainer.getByRole('dialog')
    for (const select of await evaluation.locator('select[id$=".passed"]').all()) await select.selectOption('true')
    for (const note of await evaluation.locator('textarea[id$=".note"]').all()) await note.fill('Synthetic integration evidence; not actual professional training.')
    const result = await submit(trainer, `/enrollments/${next.learner.enrollmentId}/practical-evaluation`)
    expect(result.enrollmentState).toBe('PASSED'); expect(result.certificateId).toBeGreaterThan(0)
    flow.certificateId = result.certificateId; save()
    await learner.goto('/barista/certificates'); await learner.reload()
    await expect(learner.locator(`[data-record-id="${result.certificateId}"]`)).toBeVisible()
    const fresh = await actors.page(next.learner.username); await fresh.goto('/barista/certificates')
    await expect(fresh.locator(`[data-record-id="${result.certificateId}"]`)).toBeVisible()
    const certificate = (await call(request, next.learner.username, '/me/certificates')).find((c: { id: number }) => c.id === result.certificateId)
    expect(certificate).toMatchObject({ userId: next.learner.userId, enrollmentId: next.learner.enrollmentId, recipeVersionId: main.versionId, status: 'VALID' })
    fs.writeFileSync(dir + '/qualification-first-workshop-certificate.json', JSON.stringify({ status: 'PASS', qualifiedTrainer: next.trainer, qualificationRoundId: next.roundId, learner: next.learner, sessions: flow.workshopSessions, gate: after, videoId: video.id, certificate, setup: 'Only account creation uses setup API; enrollment gates, qualification, teaching and certification use production application paths and real persisted MP4 bytes.' }, null, 2))
  } finally { await actors.close() }
})

test('a certified candidate retakes only teaching through UI with fresh video and retained independent history', async ({ browser, request }) => {
  test.skip(process.env.E2E_FULL_UI !== 'true', 'Owned three-candidate qualification only')
  test.setTimeout(120000)
  const flow: Flow = JSON.parse(fs.readFileSync(dir + '/qualification-flow.json', 'utf8'))
  const person = flow.candidates[1], id = flow.roundId!, base = `${root}/${id}/candidates/${person.candidateId}`
  const before = await call(request, 'trainingmgr', root + '/' + id) as QualificationRoundView
  const initial = before.candidates.find(c => c.candidate.id === person.candidateId)!
  expect(initial.performancePassed).toBe(true); expect(initial.certificateId).toBeGreaterThan(0)
  const actors = new Actors(browser)
  try {
    const expert = await actors.page('rdspec')
    await expert.goto('/rd-specialist/trainer-qualifications?round=' + id)
    const row = expert.getByTestId('qualification-candidate-' + person.candidateId)
    await expect(row.getByTestId('evaluation-PERFORMANCE')).toHaveCount(0)
    if (!initial.teachingPassed) {
      await row.getByLabel('Video đánh giá ứng viên').setInputFiles(videoPath)
      const video = await press(expert, base + '/recordings', 'Tải video thẩm định', 200, row)
      await expert.reload()
      await row.getByRole('button', { name: new RegExp('Xem video #' + video.id + ':') }).click()
      const player = row.locator('video')
      await expect.poll(() => player.evaluate(v => (v as HTMLVideoElement).readyState)).toBeGreaterThanOrEqual(2)
      await player.evaluate(v => (v as HTMLVideoElement).play())
      const form = row.getByTestId('evaluation-TEACHING')
      await form.getByLabel('Video làm căn cứ').selectOption(String(video.id))
      for (const checkbox of await form.getByRole('checkbox').all()) await checkbox.check()
      for (const note of await form.locator('input[type=text],input:not([type])').all()) await note.fill('Synthetic teaching retake criterion observation')
      await form.getByLabel('Nhận xét kết quả').fill('Retake only the previously failed teaching part; original performance and certificate retained.')
      await press(expert, base + '/evaluations', 'Lưu kết quả hướng dẫn', 200, form)
      await expert.reload()
    }
    const after = await call(request, 'trainingmgr', root + '/' + id) as QualificationRoundView
    const current = after.candidates.find(c => c.candidate.id === person.candidateId)!
    expect(current).toMatchObject({ performancePassed: true, teachingPassed: true, canTeach: true, certificateId: initial.certificateId })
    expect(current.evaluations.filter(a => a.part === 'PERFORMANCE')).toEqual(initial.evaluations.filter(a => a.part === 'PERFORMANCE'))
    expect(current.evaluations.filter(a => a.part === 'TEACHING').map(a => a.passed)).toEqual([false, true])
    await row.locator('details > summary').click()
    await expect(row).toContainText('Retake only the previously failed teaching part')
    fs.writeFileSync(dir + '/qualification-teaching-retake.json', JSON.stringify({ status: 'PASS_LIVE_UI', before: initial, after: current, source: 'Real authenticated video upload after certification; only failed teaching part reassessed; both teaching attempts and performance kept.' }, null, 2))
  } finally { await actors.close() }
})
