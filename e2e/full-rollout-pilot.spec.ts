import { test, expect, type Page } from '@playwright/test'
import fs from 'node:fs'
import { Actors, api, call, dir, fill, password, submit, tag } from './inventory54.helpers.js'
import type { PilotDto } from '../src/services/backend/contracts.js'

test.use({ actionTimeout: 15000 })
async function action(page: Page, path: string, name: string) {
  const pending = page.waitForResponse(r => r.url() === api + path && r.request().method() === 'POST')
  await page.getByRole('button', { name, exact: true }).click(); const response = await pending
  expect(response.status(), await response.text()).toBe(200); return response.json()
}
test('P10 fresh real ten minute ROLLOUT and second branch actual learner certificate then go live', async ({ browser, request }) => {
  test.skip(process.env.E2E_FULL_UI !== 'true', 'Owned UUID runtime only')
  test.setTimeout(1000_000)
  const f = JSON.parse(fs.readFileSync(dir + '/pilot10feedback-fixture.json', 'utf8'))
  const file = dir + '/full-rollout-checkpoint.json'
  const checkpoint = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : {}
  const save = () => fs.writeFileSync(file, JSON.stringify(checkpoint, null, 2))
  const actors = new Actors(browser)
  try {
    const rd = await actors.page('rdmanager'), bm = await actors.page('branchmgr'), trainer = await actors.page('trainer')
    let pilot: PilotDto
    if (!checkpoint.pilotId) {
      await rd.goto('/rd-manager/pilots'); await rd.getByRole('button', { name: 'Thêm mới', exact: true }).click()
      const d = rd.getByRole('dialog')
      await d.getByLabel('Chọn công thức để xem phiên bản').selectOption(String(f.recipeId))
      await d.getByRole('combobox', { name: 'Phiên bản SOP', exact: true }).selectOption(String(f.versionId))
      const today = new Date().toISOString().slice(0, 10)
      await fill(rd, { name: tag() + ' ROLLOUT', demoTenMinutes: 'true', startDate: today, endDate: today, minCertifiedStaff: '1' })
      await d.getByRole('listbox', { name: 'Chi nhánh thử nghiệm', exact: true }).selectOption(['1'])
      await d.getByRole('button', { name: 'Thêm tiêu chí', exact: true }).click()
      await fill(rd, { 'criteria[0].type': 'ABSOLUTE', 'criteria[0].cupsPerDayPerBranch': '2' })
      pilot = await submit(rd, '/pilots', 201); checkpoint.pilotId = pilot.id; save()
    } else pilot = await call(request, 'rdmanager', '/pilots/' + checkpoint.pilotId)
    await rd.goto('/rd-manager/pilots/' + pilot.id)
    if (pilot.state === 'DRAFT') { await rd.getByRole('button', { name: 'Bắt đầu thử nghiệm', exact: true }).click(); pilot = await submit(rd, `/pilots/${pilot.id}/start`) }
    const launches = await call(request, 'rdmanager', '/branch-launch-status?recipeId=' + f.recipeId)
    if (!launches.some((l: { branchId: number; status: string }) => l.branchId === 1 && l.status === 'LIVE')) {
      await rd.locator('#live-branch').selectOption('1'); await rd.getByRole('button', { name: 'Mở bán', exact: true }).click(); await submit(rd, `/pilots/${pilot.id}/branches/1/go-live`)
    }
    const sales = await call(request, 'branchmgr', '/sales?recipeId=' + f.recipeId + '&size=100')
    if (!sales.items.length) { await bm.goto('/store-manager/sales'); await bm.getByRole('button', { name: 'Thêm mới', exact: true }).click(); await fill(bm, { recipeId: String(f.recipeId), tradingDate: pilot.startDate, cupsSold: '2' }); await submit(bm, '/sales', 201) }
    if (Date.now() < Date.parse(pilot.demoEndsAt!)) await call(request, 'rdmanager', `/pilots/${pilot.id}/decision`, 'POST', { decision: 'ROLLOUT' }, 409)
    // Use the real waiting period to take a fresh employee at branch B through the ordinary learner flow.
    if (!checkpoint.learner) {
      const username = 'fullrolloutb' + Date.now().toString(36)
      const user = await call(request, 'admin', '/users', 'POST', { username, password, email: username + '@example.invalid', fullName: tag() + ' ROLLOUT B', role: 'TRAINEE', branchId: 2 }, 201)
      const assigned = await call(request, 'trainingmgr', '/assignments', 'POST', { courseId: f.courseId, branchId: 2, employeeIds: [user.id], allTrainees: false, reason: 'Owned rollout second branch actual learning' }, 201)
      checkpoint.learner = { username, userId: user.id, enrollmentId: assigned.enrollmentIds[0] }; save()
    }
    const person = checkpoint.learner, learner = await actors.page(person.username)
    if (!checkpoint.certificateId) {
      const modules = await call(request, person.username, `/enrollments/${person.enrollmentId}/modules`)
      for (const row of modules) for (const lesson of row.module.lessons) if (!row.readLessonIds.includes(lesson.id)) { await learner.goto(`/barista/learning/${person.enrollmentId}?lesson=${lesson.id}`); await action(learner, `/enrollments/${person.enrollmentId}/lessons/${lesson.id}/complete`, 'Đánh dấu hoàn thành bài') }
      const attempts = await call(request, person.username, `/enrollments/${person.enrollmentId}/quiz-attempts`)
      if (!attempts.some((a: { passed: boolean }) => a.passed)) { await learner.goto(`/barista/learning/${person.enrollmentId}/quiz`); await expect(learner.locator('input[type=radio][value=A]').first()).toBeVisible(); for (const choice of await learner.locator('input[type=radio][value=A]').all()) await choice.check(); expect((await action(learner, `/enrollments/${person.enrollmentId}/quiz-attempts`, 'Nộp bài kiểm tra')).passed).toBe(true) }
      await trainer.goto('/trainer/assessment/' + person.enrollmentId)
      const schedules = await call(request, 'trainer', `/enrollments/${person.enrollmentId}/practical-schedules`)
      if (!schedules.some((s: { status: string }) => s.status === 'SCHEDULED')) { await trainer.getByRole('button', { name: 'Đặt lịch', exact: true }).click(); const d = trainer.getByRole('dialog'); await d.locator('#scheduledAt').fill(new Date(Date.now() + 8 * 3600000).toISOString().slice(0, 16)); await d.locator('#location').fill('Owned rollout branch B practical'); await submit(trainer, `/enrollments/${person.enrollmentId}/practical-schedules`, 201) }
      await trainer.reload(); await trainer.getByRole('button', { name: 'Tải MP4 / MOV / WEBM', exact: true }).click(); await trainer.getByRole('dialog').locator('#upload-file').setInputFiles('../backend/tests/BrewForge.Api.Tests/Fixtures/synthetic-practical.mp4'); const video = await submit(trainer, `/enrollments/${person.enrollmentId}/practical-videos`, 201)
      await trainer.reload(); await trainer.getByRole('button', { name: 'Tải & xem bản ghi', exact: true }).last().click(); const player = trainer.locator('video').last(); await expect.poll(() => player.evaluate(v => (v as HTMLVideoElement).readyState)).toBeGreaterThanOrEqual(2); await player.evaluate(v => (v as HTMLVideoElement).play()); await expect.poll(() => player.evaluate(v => (v as HTMLVideoElement).currentTime)).toBeGreaterThan(0)
      await trainer.locator('#evaluation-video').selectOption(String(video.id)); await trainer.getByRole('button', { name: 'Đánh giá thực hành', exact: true }).click(); const d = trainer.getByRole('dialog'); for (const select of await d.locator('select[id$=".passed"]').all()) await select.selectOption('true'); for (const note of await d.locator('textarea[id$=".note"]').all()) await note.fill('Synthetic test footage, not actual professional certification.')
      const result = await submit(trainer, `/enrollments/${person.enrollmentId}/practical-evaluation`); expect(result.enrollmentState).toBe('PASSED'); checkpoint.certificateId = result.certificateId; checkpoint.videoId = video.id; save()
    }
    await learner.goto('/barista/certificates'); await learner.reload(); await expect(learner.locator(`[data-record-id="${checkpoint.certificateId}"]`)).toBeVisible()
    console.log('ROLLOUT_REAL_DEADLINE', pilot.demoEndsAt)
    while (Date.now() < Date.parse(pilot.demoEndsAt!) + 500) { console.log('ROLLOUT_SECONDS_LEFT', Math.ceil((Date.parse(pilot.demoEndsAt!) - Date.now()) / 1000)); await new Promise(r => setTimeout(r, Math.min(30000, Date.parse(pilot.demoEndsAt!) + 500 - Date.now()))) }
    await rd.goto('/rd-manager/pilots/' + pilot.id)
    const evaluation = await call(request, 'rdmanager', `/pilots/${pilot.id}/evaluation`); expect(evaluation).toMatchObject({ state: 'ENDED', overall: 'PASS', coverageComplete: true })
    pilot = await call(request, 'rdmanager', '/pilots/' + pilot.id)
    if (!pilot.decision) { await rd.getByRole('button', { name: 'Ghi quyết định', exact: true }).click(); await fill(rd, { decision: 'ROLLOUT', note: 'Observed real elapsed ten minute pilot; exact second branch learner qualified separately.' }); await submit(rd, `/pilots/${pilot.id}/decision`) }
    const currentLaunches = await call(request, 'rdmanager', '/branch-launch-status?recipeId=' + f.recipeId)
    if (!currentLaunches.some((l: { branchId: number; status: string }) => l.branchId === 2 && l.status === 'LIVE')) {
      await rd.reload(); await rd.locator('#live-branch').selectOption('2'); await rd.getByRole('button', { name: 'Mở bán', exact: true }).click(); await submit(rd, `/pilots/${pilot.id}/branches/2/go-live`)
    }
    await rd.reload()
    const final = await call(request, 'rdmanager', '/pilots/' + pilot.id), finalLaunches = await call(request, 'rdmanager', '/branch-launch-status?recipeId=' + f.recipeId)
    expect(final.decision.decision).toBe('ROLLOUT'); expect(finalLaunches.find((l: { branchId: number }) => l.branchId === 2)).toMatchObject({ recipeVersionId: f.versionId, status: 'LIVE', coverageMet: true })
    await call(request, 'rdmanager', `/pilots/${pilot.id}/decision`, 'POST', { decision: 'ROLLOUT' }, 409)
    const fresh = await actors.page('branchmgr2'); await fresh.goto('/store-manager/launch'); await fresh.reload()
    await fresh.locator('#filter-recipeId').fill(String(f.recipeId)); await fresh.getByRole('button', { name: 'Áp dụng', exact: true }).click()
    await expect(fresh.locator(`[data-record-id="${finalLaunches.find((l: { branchId: number }) => l.branchId === 2).id}"]`)).toContainText('Đang bán')
    fs.writeFileSync(dir + '/case-P10.json', JSON.stringify({ id: 'P10', status: 'PASS_LIVE_UI', fixture: f, pilot: final, evaluation, launches: finalLaunches, learner: person, certificateId: checkpoint.certificateId, limits: 'Real ten minute demo; calendar pilot lifecycle is a separate case. Synthetic playable video validates software workflow only.' }, null, 2))
  } finally { await actors.close() }
})
