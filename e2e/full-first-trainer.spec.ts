import { test, expect } from '@playwright/test'
import fs from 'node:fs'
import process from 'node:process'
import { Actors, call, dir, password, submit, tag } from './inventory54.helpers.js'

test('freshly authored mandatory workshops retain roster and route to approved first-trainer qualification', async ({ browser, request }) => {
  test.skip(process.env.E2E_FULL_UI !== 'true', 'Isolated full review only')
  test.setTimeout(150_000)
  const main = JSON.parse(fs.readFileSync(dir + '/main-flow.json', 'utf8'))
  const actors = new Actors(browser), tm = await actors.page('trainingmgr'), bm = await actors.page('branchmgr')
  const prefix = 'fullfirst' + Date.now().toString(36)
  if (!main.learners.length) {
    for (let index = 0; index < 2; index++) {
      const username = prefix + index, user = await call(request, 'admin', '/users', 'POST', { username, password, email: username + '@example.invalid', fullName: prefix + ' ' + index, role: 'TRAINEE', branchId: 1 }, 201)
      main.learners.push({ username, userId: user.id, enrollmentId: 0 })
    }
    fs.writeFileSync(dir + '/main-flow.json', JSON.stringify(main, null, 2))
  }
  await tm.goto('/training-manager/assignments')
  await tm.getByRole('button', { name: 'Thêm mới', exact: true }).click()
  const d = tm.getByRole('dialog')
  await d.getByRole('combobox', { name: 'Khóa học', exact: true }).selectOption(String(main.courseId))
  await d.getByRole('combobox', { name: 'Chi nhánh', exact: true }).selectOption('1')
  for (const learner of main.learners) {
    const picker = d.locator('[data-field=employeeIds]')
    await picker.getByPlaceholder('Tìm tên hoặc tên đăng nhập…').fill(learner.username)
    await picker.locator(`input[value="${learner.userId}"]`).check()
  }
  const assigned = await submit(tm, '/assignments', 201)
  expect(assigned.enrollmentIds.length + assigned.alreadyEnrolled.length).toBe(2)
  const rows = await call(request, 'trainingmgr', `/assignments?courseId=${main.courseId}&size=100`)
  for (const learner of main.learners) learner.enrollmentId = rows.items.find((r: { userId: number }) => r.userId === learner.userId).enrollmentId
  fs.writeFileSync(dir + '/main-flow.json', JSON.stringify(main, null, 2))
  for (const requirementId of main.requirements.slice(main.sessions.length)) {
    await bm.goto('/store-manager/workshops')
    await bm.getByLabel('Khóa PRODUCT', { exact: true }).selectOption(String(main.courseId))
    await bm.getByLabel('Nội dung workshop', { exact: true }).selectOption(String(requirementId))
    const start = Date.now() + (main.sessions.length + 2) * 86400000
    const local = (value: number) => new Date(value + 7 * 3600000).toISOString().slice(0, 16)
    await bm.getByLabel('Bắt đầu (giờ Việt Nam)').fill(local(start))
    await bm.getByLabel('Kết thúc (giờ Việt Nam)').fill(local(start + 1800000))
    await bm.getByLabel('Phòng / quầy', { exact: true }).fill(tag() + ' first trainer ' + requirementId)
    await bm.getByLabel('Địa chỉ cụ thể').fill('Owned full retest branch1 room')
    await bm.getByLabel('Sức chứa', { exact: true }).fill('2')
    let pending = bm.waitForResponse(r => r.url().endsWith('/workshops') && r.request().method() === 'POST')
    await bm.getByRole('button', { name: 'Lưu lịch workshop', exact: true }).click()
    const response = await pending
    expect(response.status()).toBe(200)
    const id = (await response.json()).id
    main.sessions.push(id)
    fs.writeFileSync(dir + '/main-flow.json', JSON.stringify(main, null, 2))
    await bm.getByRole('button', { name: 'Xem buổi ' + id, exact: true }).click()
    for (const learner of main.learners) await bm.getByRole('group', { name: /Chọn nhiều học viên/ }).getByLabel(new RegExp('lượt ' + learner.enrollmentId + '$')).check()
    pending = bm.waitForResponse(r => r.url().endsWith(`/${id}/participants`) && r.request().method() === 'POST')
    await bm.getByRole('button', { name: 'Thêm học viên đã chọn', exact: true }).click()
    expect((await pending).status()).toBe(204)
    await bm.reload()
  }
  await tm.goto('/training-manager/workshops?session=' + main.sessions[0])
  const eligible = await call(request, 'trainingmgr', `/courses/${main.courseId}/eligible-trainers?size=100`)
  expect(eligible.items.filter((r: { eligible: boolean }) => r.eligible)).toHaveLength(0)
  await expect(tm.getByRole('button', { name: 'Phân công / đổi giảng viên', exact: true })).toBeDisabled()
  await expect(tm.getByRole('link', { name: 'Mở thẩm định giảng viên cho SOP mới', exact: true })).toBeVisible()
  await call(request, 'trainingmgr', `/workshops/${main.sessions[0]}/assign`, 'POST', { trainerId: 5 }, 409)
  const workshops = await call(request, 'branchmgr', '/workshops')
  for (const id of main.sessions) expect(workshops.find((w: { session: { id: number } }) => w.session.id === id).participants).toHaveLength(2)
  fs.writeFileSync(dir + '/case-W01.json', JSON.stringify({ id: 'W01', result: 'PASS_PENDING_QUALIFICATION', authoringAssignmentRoster: 'PASS_LIVE_UI', courseId: main.courseId, versionId: main.versionId, sessions: main.sessions, qualifiedTrainers: 0, reason: 'No initial qualified trainer. UI/server retain the roster and route the training manager to the approved qualification process. Full delivery is verified by full-trainer-qualification.spec.ts; no certificate or gate is seeded.' }, null, 2))
  await actors.close()
})
