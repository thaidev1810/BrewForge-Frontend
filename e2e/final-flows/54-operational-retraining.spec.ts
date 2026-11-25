import { test, expect, type Page } from '@playwright/test'
import fs from 'node:fs'
import process from 'node:process'
import { Actors, api } from './harness.js'

async function submit(page: Page, suffix: string, status = 200) {
  const pending = page.waitForResponse(r => r.request().method() === 'POST' && new URL(r.url()).pathname.endsWith(suffix))
  await page.getByRole('dialog').locator('button[type=submit]').click()
  const response = await pending; expect(response.status()).toBe(status); return response.json()
}
test('OPERATIONS new retraining cycle requires new learning and recording before close UI', async ({ browser }, info) => {
  test.skip(process.env.E2E_USE_ISOLATED_HOST !== 'true', 'Dedicated operational database only')
  test.setTimeout(240_000)
  const s = JSON.parse(fs.readFileSync(process.env.E2E_PRODUCT_LEDGER!, 'utf8'))
  const q = JSON.parse(fs.readFileSync('e2e-private/' + (process.env.E2E_OPERATIONS_PREFIX || 'operations') + '-quality-20261125.json', 'utf8'))
  const actors = new Actors(browser, String(info.project.use.baseURL), process.env.E2E_PRODUCT_OPERATIONS)
  let stage = 'current obligation'
  try {
    const username = 'pd' + s.runId.split('_').at(-1) + '_u0'
    const learner = await actors.loginGenerated(username, process.env.E2E_NEW_TEST_PASSWORD!, '/trainer/dashboard')
    const trainer = await actors.login('TRAINER'), auditor = await actors.login('QUALITY_AUDITOR')
    const duty = await api(auditor, 'CorrectiveActions.Get', { id: q.actionId })
    const id = (duty.data.obligations as { employeeId: number; enrollmentId: number }[]).find(o => o.employeeId === s.users[0].id)!.enrollmentId
    expect(id).toBeGreaterThan(0); expect(id).not.toBe(s.ids.enrollment0)
    expect(['ASSIGNED','IN_PROGRESS','ELIGIBLE']).toContain((await api(learner, 'Enrollments.Get', { id })).data.state)
    const modules = (await api(learner, 'Enrollments.Modules', { id })).data as unknown as { module: { lessons: { id: number }[] }; readLessonIds: number[] }[]
    stage = 'new learning UI'
    for (const row of modules) for (const lesson of row.module.lessons) {
      if (row.readLessonIds.includes(lesson.id)) continue
      await learner.goto('/trainer/learning/' + id + '?lesson=' + lesson.id)
      const completion = learner.waitForResponse(r => r.request().method() === 'POST' && new URL(r.url()).pathname.endsWith('/lessons/' + lesson.id + '/complete'))
      await learner.getByRole('button', { name: 'Đánh dấu hoàn thành bài', exact: true }).click(); expect((await completion).status()).toBe(200)
    }
    const quizHistory = await api(learner, 'Enrollments.QuizAttempts', { id })
    if (!(quizHistory.data as unknown as { passed: boolean }[]).some(attempt => attempt.passed)) {
    stage = 'new quiz UI'
    await learner.goto('/trainer/learning/' + id + '/quiz')
    await expect(learner.locator('input[type=radio][value=A]').first()).toBeVisible()
    for (const radio of await learner.locator('input[type=radio][value=A]').all()) await radio.check()
    const quiz = learner.waitForResponse(r => r.request().method() === 'POST' && new URL(r.url()).pathname.endsWith('/quiz-attempts'))
    await learner.getByRole('button', { name: 'Nộp bài kiểm tra', exact: true }).click(); expect((await quiz).status()).toBe(200)
    }
    const course = await api(trainer, 'Courses.Get', { id: s.ids.course })
    const items = (course.data.practicalChecklist as { recipeStepId: number }[]).map(i => ({ recipeStepId: i.recipeStepId, lessonId: null, passed: true, note: null }))
    stage = 'old recording cannot satisfy new cycle'
    const old = s.cases['MEDIA-PRACTICAL-true'].videoId
    expect((await api(trainer, 'Enrollments.EvaluatePractical', { id }, { practicalVideoId: old, items })).status).toBe(400)
    expect((await api(auditor, 'CorrectiveActions.Close', { id: q.actionId }, { note: 'Not complete yet' })).status).toBe(409)
    stage = 'fresh real MP4 UI'
    await trainer.goto('/trainer/assessment/' + id)
    await trainer.getByRole('button', { name: 'Tải MP4 / MOV / WEBM', exact: true }).click()
    await trainer.locator('#upload-file').setInputFiles('../backend/tests/BrewForge.Api.Tests/Fixtures/synthetic-practical.mp4')
    const video = await submit(trainer, '/enrollments/' + id + '/practical-videos', 201)
    await trainer.getByRole('dialog').locator('footer').getByRole('button', { name: 'Đóng', exact: true }).click()
    stage = 'authenticated MP4 load'; await trainer.getByRole('button', { name: 'Tải & xem bản ghi', exact: true }).last().click()
    const player = trainer.locator('video').last()
    await expect.poll(() => player.evaluate(el => (el as HTMLVideoElement).readyState)).toBeGreaterThanOrEqual(2)
    stage = 'MP4 play pause seek'; await player.evaluate(async el => { const v = el as HTMLVideoElement; v.muted = true; await v.play(); v.pause(); v.currentTime = .5 })
    await expect.poll(() => player.evaluate(el => (el as HTMLVideoElement).currentTime)).toBeGreaterThanOrEqual(.49)
    stage = 'MP4 selection'; await trainer.locator('#evaluation-video').selectOption(String(video.id))
    await trainer.getByRole('button', { name: 'Đánh giá thực hành', exact: true }).click()
    for (let index = 0; index < items.length; index++) await trainer.locator(`[id="items[${index}].passed"]`).selectOption('true')
    stage = 'new evaluation submit'; const evaluation = await submit(trainer, '/enrollments/' + id + '/practical-evaluation'); expect(evaluation.certificateId).toBeGreaterThan(0); const renewed = await api(learner, 'Certificates.Get', { id: evaluation.certificateId }); expect(renewed.ok).toBe(true); expect(renewed.data.enrollmentId).toBe(id); expect(renewed.data.assessedById).toBe(s.ids.evaluator); expect(Date.parse(String(renewed.data.issuedAt))).toBeGreaterThanOrEqual(Date.parse(String((duty.data.obligations as { assignedAt: string }[])[0].assignedAt)))
    stage = 'obligation refetch and close UI'
    await auditor.goto('/quality-auditor/corrective-actions/' + q.actionId); await auditor.reload()
    await auditor.getByRole('button', { name: 'Đóng khắc phục', exact: true }).click()
    await auditor.locator('#note').fill('Synthetic deviation corrected; new assigned learning cycle independently assessed')
    await submit(auditor, '/corrective-actions/' + q.actionId + '/close')
    await auditor.getByRole('dialog').locator('footer').getByRole('button', { name: 'Đóng', exact: true }).click(); await auditor.reload()
    expect((await api(auditor, 'CorrectiveActions.Get', { id: q.actionId })).data.status).toBe('CLOSED')
    expect((await api(auditor, 'Certificates.Get', { id: s.ids.certificate })).ok).toBe(true)
    const fresh = await actors.loginGenerated(username, process.env.E2E_NEW_TEST_PASSWORD!, '/trainer/dashboard')
    expect((await api(fresh, 'Certificates.Get', { id: evaluation.certificateId })).ok).toBe(true)
    fs.writeFileSync('e2e-private/' + (process.env.E2E_OPERATIONS_PREFIX || 'operations') + '-retraining-20261125.json', JSON.stringify({ actionId: q.actionId, enrollmentId: id, priorCertificateId: s.ids.certificate, renewedCertificateId: evaluation.certificateId, videoId: video.id, result: 'PASS_ISOLATED', execution: 'actual UI and HTTP with isolated PostgreSQL', assertions: ['new lessons, quiz, recording and independent evaluation', 'old video and early close rejected', 'same-version certificate renewal follows existing contract; new enrollment/evaluator attribution persists across login', 'action CLOSED refetched after F5'] }, null, 2))
  } catch { throw new Error('Sanitized operational retraining failure at ' + stage) }
  finally { await actors.close() }
})
