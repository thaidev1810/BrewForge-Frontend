import fs from 'node:fs'
import { test, expect } from '@playwright/test'
import { api, call, login, password } from './inventory54.helpers.js'

test('BA-WORKSHOP-HANDOFF assigned trainer declines, manager reassigns, roster is retained', async ({ browser, request }, info) => {
  test.setTimeout(240_000)
  // API setup: course, requirement, qualification, roster enrollment; UI performs the handoff under test.
  const recipes = await call(request, 'rdspec', '/recipes?page=1&size=100')
  const courses = await call(request, 'trainer', '/courses?page=1&size=100')
  const usedVersions = new Set(courses.items.filter((c: { courseType: string }) => c.courseType === 'PRODUCT').map((c: { recipeVersionId: number | null }) => c.recipeVersionId))
  const versionId = recipes.items.find((r: { releasedVersionId?: number | null }) => r.releasedVersionId && !usedVersions.has(r.releasedVersionId))?.releasedVersionId
  expect(versionId).toBeTruthy()
  const course = await call(request, 'trainer', '/courses', 'POST', { courseType: 'PRODUCT', recipeVersionId: versionId, title: `BA workshop ${Date.now()}` }, 201)
  const requirement = await call(request, 'trainer', `/workshops/courses/${course.id}/requirements`, 'POST', { name: 'Workshop nghiệm thu', skill: 'Thực hiện đúng SOP', durationMinutes: 30, mandatory: true, passCriteria: 'Thực hiện đúng bước', criticalSkills: ['An toàn'], preparationModuleIds: [] })
  for (const module of course.modules) {
    if (module.source !== 'GENERATED') await call(request, 'trainer', `/course-modules/${module.id}`, 'PUT', { durationMinutes: 5 })
    if (!module.lessons.length) await call(request, 'trainer', `/course-modules/${module.id}/lessons`, 'POST', { title: 'Bài học fixture', content: 'Thực hiện theo quy trình.' }, 201)
    else if (module.source !== 'GENERATED') for (const lesson of module.lessons) await call(request, 'trainer', `/lessons/${lesson.id}`, 'PUT', { title: lesson.title, content: 'Thực hiện theo quy trình.' })
    await call(request, 'trainer', `/courses/${course.id}/quiz/questions`, 'POST', { courseModuleId: module.id, questionText: 'Cách thực hiện?', options: [{ key: 'A', text: 'Theo SOP' }, { key: 'B', text: 'Bỏ qua' }], correctOption: 'A' }, 201)
  }
  await call(request, 'trainer', `/courses/${course.id}/submit`, 'POST')
  await call(request, 'rdmanager', `/courses/${course.id}/approve`, 'POST')
  const trainee = await call(request, 'trainee', '/auth/me')
  const trainers = await Promise.all(['trainer', 'trainer1'].map(user => call(request, user, '/auth/me')))
  const assignment = await call(request, 'trainer', '/assignments', 'POST', { courseId: course.id, branchId: 1, employeeIds: [Number(trainee.id)] }, 201)
  const enrollmentId = assignment.enrollmentIds[0]
  expect(enrollmentId).toBeTruthy()
  const options = await call(request, 'trainingmgr', '/trainer-qualifications/options')
  const expertId = options.experts.find((x: { role: string }) => x.role === 'RD_SPECIALIST').id
  const round = await call(request, 'trainingmgr', '/trainer-qualifications', 'POST', { courseId: course.id, name: 'Đợt fixture workshop', candidateIds: trainers.map(t => Number(t.id)), teachingChecklist: ['Giải thích', 'Làm mẫu', 'Sửa lỗi'] })
  await call(request, 'rdmanager', `/trainer-qualifications/${round.id}/approve`, 'POST', { reason: 'Phê duyệt checklist fixture', experts: [{ expertId, scope: 'BOTH', rationale: 'Chuyên gia fixture đúng phiên bản' }] })
  const detail = await call(request, 'trainingmgr', `/trainer-qualifications/${round.id}`)
  const expert = detail.experts[0].id
  const session = await call(request, 'trainingmgr', `/trainer-qualifications/${round.id}/sessions`, 'POST', { expertAssignmentId: expert, startsAt: new Date(Date.now()-7200000).toISOString(), endsAt: new Date(Date.now()-3600000).toISOString(), location: 'Phòng fixture' })
  const auth = await request.post(api + '/auth/login', { data: { username: 'rdspec', password } })
  const headers = { Authorization: `Bearer ${(await auth.json()).accessToken}` }
  for (const [index, row] of detail.candidates.entries()) {
    const candidate = row.candidate, username = ['trainer', 'trainer1'][index]
    for (const m of await call(request, username, `/enrollments/${candidate.enrollmentId}/modules`)) await call(request, username, `/enrollments/${candidate.enrollmentId}/modules/${m.module.id}/complete`, 'POST')
    const quiz = await call(request, username, `/enrollments/${candidate.enrollmentId}/quiz`)
    await call(request, username, `/enrollments/${candidate.enrollmentId}/quiz-attempts`, 'POST', { answers: quiz.questions.map((q: { id: number }) => ({ questionId: q.id, selectedOption: 'A' })) })
    await call(request, 'rdspec', `/trainer-qualifications/${round.id}/sessions/${session.id}/candidates/${candidate.id}/attendance`, 'POST', { present: true, note: 'Điểm danh fixture' })
    const upload = await request.post(api + `/trainer-qualifications/${round.id}/candidates/${candidate.id}/recordings`, { headers, multipart: { file: { name: 'fixture.mp4', mimeType: 'video/mp4', buffer: fs.readFileSync('../backend/tests/BrewForge.Api.Tests/Fixtures/synthetic-practical.mp4') } } })
    expect(upload.status()).toBe(200)
    const video = await upload.json()
    for (const part of ['PERFORMANCE', 'TEACHING']) {
      const items = JSON.parse(part === 'PERFORMANCE' ? detail.round.performanceChecklistJson : detail.round.teachingChecklistJson) as string[]
      await call(request, 'rdspec', `/trainer-qualifications/${round.id}/candidates/${candidate.id}/evaluations`, 'POST', { part, practicalVideoId: video.id, marks: items.map(item => ({ item, passed: true, note: 'Fixture' })), comment: 'Fixture đánh giá', submissionKey: crypto.randomUUID() })
    }
    await call(request, 'trainingmgr', `/workshops/teaching-scope/${trainers[index].id}/1`, 'POST', undefined, 204)
  }
  const bmContext = await browser.newContext(), tmContext = await browser.newContext(), t1Context = await browser.newContext(), t2Context = await browser.newContext()
  const bm = await bmContext.newPage(), tm = await tmContext.newPage(), t1 = await t1Context.newPage(), t2 = await t2Context.newPage()
  await login(bm, 'branchmgr'); await login(tm, 'trainingmgr'); await login(t1, 'trainer'); await login(t2, 'trainer1')
  await bm.goto('/store-manager/workshops')
  await bm.getByLabel('Khóa PRODUCT', { exact: true }).selectOption(String(course.id))
  await bm.getByLabel('Nội dung workshop', { exact: true }).selectOption(String(requirement.id))
  const local = (d: Date) => new Date(d.getTime()+7*3600000).toISOString().slice(0,16)
  const start = new Date(Date.now()+(Number(course.id)+3)*86400000)
  await bm.getByLabel('Bắt đầu (giờ Việt Nam)').fill(local(start)); await bm.getByLabel('Kết thúc (giờ Việt Nam)').fill(local(new Date(start.getTime()+1800000)))
  await bm.getByLabel('Phòng / quầy', { exact: true }).fill(`Phòng fixture ${course.id}`); await bm.getByLabel('Địa chỉ cụ thể').fill('Chi nhánh fixture'); await bm.getByLabel('Sức chứa', { exact: true }).fill('2')
  const create = bm.waitForResponse(r => r.url().endsWith('/workshops') && r.request().method() === 'POST')
  await bm.getByRole('button', { name: 'Lưu lịch workshop' }).click(); const created = await create; expect(created.status()).toBe(200)
  const workshop = await created.json()
  await bm.getByRole('button', { name: `Xem buổi ${workshop.id}`, exact: true }).click()
  await bm.getByRole('group', { name: /Chọn nhiều học viên/ }).getByLabel(new RegExp(`lượt ${enrollmentId}$`)).check()
  const roster = bm.waitForResponse(r => r.url().endsWith(`/workshops/${workshop.id}/participants`) && r.request().method() === 'POST')
  await bm.getByRole('button', { name: 'Thêm học viên đã chọn' }).click(); expect((await roster).status()).toBe(204)
  const assign = async (trainerId: number) => { await tm.goto('/training-manager/workshops'); await tm.getByRole('button', { name: `Xem buổi ${workshop.id}`, exact: true }).click(); await tm.getByLabel('Giảng viên đúng SOP và phạm vi', { exact: true }).selectOption(String(trainerId)); const response = tm.waitForResponse(r => r.url().endsWith(`/workshops/${workshop.id}/assign`) && r.request().method() === 'POST'); await tm.getByRole('button', { name: 'Phân công / đổi giảng viên' }).click(); expect((await response).status()).toBe(204) }
  await assign(Number(trainers[0].id)); await t1.goto('/trainer/workshops'); await t1.getByRole('button', { name: `Xem buổi ${workshop.id}`, exact: true }).click()
  await t1.getByLabel('Lý do nhận / từ chối').fill('Không thể nhận lịch fixture')
  const decline = t1.waitForResponse(r => r.url().endsWith(`/workshops/${workshop.id}/reply`) && r.request().method() === 'POST')
  await t1.getByRole('button', { name: 'Từ chối, giữ học viên' }).click(); expect((await decline).status()).toBe(204)
  const declined = (await call(request, 'trainingmgr', '/workshops')).find((x: { session: { id: number } }) => x.session.id === workshop.id)
  expect(declined.session).toMatchObject({ state: 'WAITING_TRAINER', reason: 'Không thể nhận lịch fixture' })
  expect(declined.participants.some((p: { participant: { enrollmentId: number } }) => p.participant.enrollmentId === enrollmentId)).toBe(true)
  await bm.goto('/store-manager/notifications'); await bm.reload()
  const declineNotice = bm.locator('article').filter({ hasText: `Buổi ${workshop.id}:` }).filter({ hasText: 'Không thể nhận lịch fixture' })
  await expect(declineNotice).toBeVisible()
  await declineNotice.locator('p').first().screenshot({ path: info.outputPath('decline-notification.png') })
  await assign(Number(trainers[1].id)); await t2.goto('/trainer/workshops'); await t2.getByRole('button', { name: `Xem buổi ${workshop.id}`, exact: true }).click()
  await t2.getByLabel('Lý do nhận / từ chối').fill('Đồng ý nhận lịch fixture')
  const accept = t2.waitForResponse(r => r.url().endsWith(`/workshops/${workshop.id}/reply`) && r.request().method() === 'POST')
  await t2.getByRole('button', { name: 'Nhận buổi', exact: true }).click(); expect((await accept).status()).toBe(204)
  const data = await call(request, 'trainingmgr', '/workshops')
  const saved = data.find((x: { session: { id: number } }) => x.session.id === workshop.id)
  expect(saved.session).toMatchObject({ state: 'CONFIRMED', courseId: course.id, recipeVersionId: versionId, trainerId: Number(trainers[1].id) })
  expect(saved.participants.some((p: { participant: { enrollmentId: number } }) => p.participant.enrollmentId === enrollmentId)).toBe(true)
  await t2.reload(); await expect(t2.getByRole('button', { name: `Xem buổi ${workshop.id}`, exact: true })).toBeVisible()
  await t2.getByRole('button', { name: `Xem buổi ${workshop.id}`, exact: true }).screenshot({ path: info.outputPath('workshop-confirmed.png') })
  await Promise.all([bmContext.close(), tmContext.close(), t1Context.close(), t2Context.close()])
})
