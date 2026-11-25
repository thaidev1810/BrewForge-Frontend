import { test, expect, type Page } from '@playwright/test'
import fs from 'node:fs'
import process from 'node:process'
import { Actors, api } from './harness.js'

async function closeAction(page: Page, id: number) {
  await page.goto('/quality-auditor/corrective-actions/' + id)
  await page.getByRole('button', { name: 'Đóng khắc phục', exact: true }).click()
  await page.locator('#note').fill('Owned upgraded pre020 fixture: deviation corrected and transition policy verified')
  const pending = page.waitForResponse(r => r.request().method() === 'POST' && new URL(r.url()).pathname.endsWith('/corrective-actions/' + id + '/close'))
  await page.getByRole('dialog').locator('button[type=submit]').click(); expect((await pending).status()).toBe(200)
  await page.getByRole('dialog').locator('footer').getByRole('button', { name: 'Đóng', exact: true }).click(); await page.reload()
}

test('LEG actual pre020 API fixture upgrades with conservative duties, dedup assignment, explicit waiver and immutable closed history', async ({ browser }, info) => {
  test.skip(fs.existsSync('e2e-private/provider-20261126-legacy-acceptance.json'), 'Historical upgrade acceptance already recorded; later cycle test resumes its retained mutations')
  test.skip(process.env.E2E_OPERATIONAL_HOST_MANIFEST !== 'e2e-private/provider-20261126-legacy-host.json', 'Historical upgraded isolated DB only')
  test.setTimeout(150_000)
  const origin = JSON.parse(fs.readFileSync('e2e-private/provider-20261126-legacy-origin.json', 'utf8'))
  const actors = new Actors(browser, String(info.project.use.baseURL), 'e2e-private/provider-20261126-legacy-operations.json')
  const results: object[] = []
  try {
    const qa = await actors.login('QUALITY_AUDITOR'), trainer = await actors.login('TRAINER')
    expect(origin.pre020TableAbsent).toBe(true)
    for (const row of origin.actions) {
      const current = await api(qa, 'CorrectiveActions.Get', { id: row.id }); expect(current.ok).toBe(true)
      if (row.snapshot.status === 'CLOSED') {
        for (const field of ['status','closedAt','closedBy','closureNote','createdAt']) expect(current.data[field]).toEqual(row.snapshot[field])
        expect(current.data.obligations).toEqual([])
        expect((await api(qa, 'CorrectiveActions.Close', { id: row.id }, { note: 'must not overwrite history' })).status).toBe(409)
        results.push({ case: 'LEG07', id: row.id, result: 'PASS_ISOLATED', actual: 'pre-upgrade closed history unchanged, no duty backfill' })
        continue
      }
      if (!row.snapshot.retrainingRequired) {
        expect(current.data.obligations).toEqual([])
        await closeAction(qa, row.id)
        expect((await api(qa, 'CorrectiveActions.Get', { id: row.id })).data.status).toBe('CLOSED')
        results.push({ case: 'LEG03', id: row.id, result: 'PASS_ISOLATED', actual: 'no retraining remains closable through UI' })
        continue
      }
      const duties = current.data.obligations as { id: number; legacy: boolean; status: string; completed: boolean; enrollmentId: number }[]
      expect(duties).toHaveLength(1); expect(duties[0].legacy).toBe(true); expect(duties[0].status).toBe('PENDING'); expect(duties[0].completed).toBe(false)
      expect((await api(qa, 'CorrectiveActions.Close', { id: row.id }, { note: 'old cycle is not linked' })).status).toBe(409)
      await qa.goto('/quality-auditor/corrective-actions/' + row.id); await qa.getByRole('tab', { name: 'Học lại', exact: true }).click()
      for (const width of [1440,768,390,360]) { await qa.setViewportSize({ width, height: 1000 }); expect(await qa.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true) }
      await qa.setViewportSize({ width: 1440, height: 1000 })
      if (row.label.startsWith('LEG01')) {
        const assigned = await api(qa, 'CorrectiveActions.AssignRetraining', { id: row.id }, { courseId: row.courseId })
        expect(assigned.ok).toBe(true)
        const repeated = await api(qa, 'CorrectiveActions.AssignRetraining', { id: row.id }, { courseId: row.courseId })
        expect(repeated.ok).toBe(true)
        const read = (await api(qa, 'CorrectiveActions.Get', { id: row.id })).data.obligations as typeof duties
        expect(read).toHaveLength(1); expect(read[0].id).toBe(duties[0].id); expect(read[0].enrollmentId).not.toBe(row.enrollmentId)
        expect((repeated.data.results as { enrollmentId: number }[])[0].enrollmentId).toBe(read[0].enrollmentId)
        expect((await api(qa, 'CorrectiveActions.Close', { id: row.id }, { note: 'new cycle unfinished' })).status).toBe(409)
        results.push({ case: 'LEG01/04', id: row.id, enrollmentId: read[0].enrollmentId, result: 'PASS_ISOLATED', actual: 'old pass rejected; one fresh linked cycle and obligation after repeated assignment' })
      } else {
        expect((await api(trainer, 'CorrectiveActions.ExemptObligation', { id: row.id, employeeId: row.employeeId }, { reason: 'wrong role' })).status).toBe(403)
        expect((await api(qa, 'CorrectiveActions.ExemptObligation', { id: row.id, employeeId: row.employeeId }, { reason: '' })).status).toBe(400)
        await qa.getByRole('button', { name: 'Miễn học lại có lý do', exact: true }).click()
        const reason = 'Synthetic legacy reconciliation exercise; historical unlinked pass requires explicit handling'
        await qa.locator('#reason').fill(reason)
        const pending = qa.waitForResponse(r => r.request().method() === 'POST' && new URL(r.url()).pathname.endsWith('/obligations/' + row.employeeId + '/exempt'))
        await qa.getByRole('dialog').locator('button[type=submit]').click(); expect((await pending).status()).toBe(200)
        await qa.getByRole('dialog').locator('footer').getByRole('button', { name: 'Đóng', exact: true }).click(); await qa.reload()
        const waived = ((await api(qa, 'CorrectiveActions.Get', { id: row.id })).data.obligations as { status: string; exemptReason: string; exemptedBy: number }[])[0]
        expect(waived.status).toBe('EXEMPTED'); expect(waived.exemptReason).toBe(reason); expect(waived.exemptedBy).toBeGreaterThan(0)
        await closeAction(qa, row.id)
        expect((await api(qa, 'CorrectiveActions.Get', { id: row.id })).data.status).toBe('CLOSED')
        results.push({ case: 'LEG02/06/08', id: row.id, result: 'PASS_ISOLATED', actual: 'genuine post-action pre020 pass is conservatively unlinked by transition policy; explicit reasoned authorized UI waiver unblocks closure' })
      }
    }
    fs.writeFileSync('e2e-private/provider-20261126-legacy-acceptance.json', JSON.stringify({ result: 'PASS_ISOLATED', classification: 'actual historical pre020 fixture upgraded on disposable PostgreSQL; API/UI compatibility, not shared legacy live', sourceCommit: origin.sourceCommit, database: origin.database, runtime: '5114/5176', results, remaining: ['LEG05 reset and multiple-action cycle combinations not all executed in browser', 'new assigned legacy cycle full learning/practical completion remains separate'], screenshots: false }, null, 2))
  } finally { await actors.close() }
})

test('LEG05 upgraded legacy duty shares one fresh cycle, survives quiz lock/reset and closes after real new practical', async ({ browser }, info) => {
  test.skip(process.env.E2E_OPERATIONAL_HOST_MANIFEST !== 'e2e-private/provider-20261126-legacy-host.json', 'Upgraded owned fixture only')
  test.setTimeout(240_000)
  const acceptance = JSON.parse(fs.readFileSync('e2e-private/provider-20261126-legacy-acceptance.json', 'utf8'))
  const origin = JSON.parse(fs.readFileSync('e2e-private/provider-20261126-legacy-origin.json', 'utf8'))
  const legacy = origin.actions.find((r: { label: string }) => r.label.startsWith('LEG01'))
  const id = acceptance.results.find((r: { case: string }) => r.case === 'LEG01/04').enrollmentId
  const actors = new Actors(browser, String(info.project.use.baseURL), 'e2e-private/provider-20261126-legacy-cycle-operations.json')
  try {
    const qa = await actors.login('QUALITY_AUDITOR'), trainer = await actors.login('TRAINER'), learner = await actors.login('TRAINEE'), tm = await actors.login('TRAINING_MANAGER')
    const audit = await api(qa, 'BranchAudits.Create', {}, { branchId: 1, recipeVersionId: legacy.versionId, retrainingRequired: true, employeeIds: [legacy.employeeId], items: [{ criterion: 'Synthetic second action sharing a legacy retake', expected: 'standard', actual: 'deviation', passed: false, critical: true }] })
    expect(audit.ok).toBe(true); const secondId = Number(audit.data.correctiveActionId)
    const linked = await api(qa, 'CorrectiveActions.AssignRetraining', { id: secondId }, { courseId: legacy.courseId })
    expect(linked.ok).toBe(true); expect((linked.data.results as { enrollmentId: number }[])[0].enrollmentId).toBe(id)
    // Exercise actual quiz exhaustion and official reset. API preparation is labelled separately from UI learning below.
    for (let n = 0; n < 10; n++) {
      if ((await api(learner, 'Enrollments.Get', { id })).data.state === 'LOCKED') break
      const modules = (await api(learner, 'Enrollments.Modules', { id })).data as unknown as { module: { lessons: { id: number }[] } }[]
      for (const m of modules) for (const lesson of m.module.lessons) expect((await api(learner, 'Enrollments.CompleteLesson', { id, lessonId: lesson.id })).ok).toBe(true)
      const quiz = await api(learner, 'Enrollments.Quiz', { id }); expect(quiz.ok).toBe(true)
      expect((await api(learner, 'Enrollments.AttemptQuiz', { id }, { answers: (quiz.data.questions as { id: number }[]).map(q => ({ questionId: q.id, selectedOption: 'B' })) })).ok).toBe(true)
    }
    expect((await api(learner, 'Enrollments.Get', { id })).data.state).toBe('LOCKED')
    expect((await api(qa, 'CorrectiveActions.Close', { id: legacy.id }, { note: 'locked cycle must not count' })).status).toBe(409)
    expect((await api(tm, 'Enrollments.Reset', { id })).ok).toBe(true)
    for (const actionId of [legacy.id, secondId]) {
      const duty = ((await api(qa, 'CorrectiveActions.Get', { id: actionId })).data.obligations as { enrollmentId: number; completed: boolean }[])[0]
      expect(duty.enrollmentId).toBe(id); expect(duty.completed).toBe(false)
    }
    const modules = (await api(learner, 'Enrollments.Modules', { id })).data as unknown as { module: { lessons: { id: number }[] } }[]
    for (const m of modules) for (const lesson of m.module.lessons) {
      await learner.goto('/barista/learning/' + id + '?lesson=' + lesson.id)
      const pending = learner.waitForResponse(r => r.request().method() === 'POST' && new URL(r.url()).pathname.endsWith('/lessons/' + lesson.id + '/complete'))
      await learner.getByRole('button', { name: 'Đánh dấu hoàn thành bài', exact: true }).click(); expect((await pending).status()).toBe(200)
    }
    await learner.goto('/barista/learning/' + id + '/quiz')
    await expect(learner.locator('input[type=radio][value=A]').first()).toBeVisible()
    for (const radio of await learner.locator('input[type=radio][value=A]').all()) await radio.check()
    const quiz = learner.waitForResponse(r => r.request().method() === 'POST' && new URL(r.url()).pathname.endsWith('/quiz-attempts'))
    await learner.getByRole('button', { name: 'Nộp bài kiểm tra', exact: true }).click(); expect((await quiz).status()).toBe(200)
    await trainer.goto('/trainer/assessment/' + id)
    await trainer.getByRole('button', { name: 'Tải MP4 / MOV / WEBM', exact: true }).click()
    await trainer.locator('#upload-file').setInputFiles('../backend/tests/BrewForge.Api.Tests/Fixtures/synthetic-practical.mp4')
    const upload = trainer.waitForResponse(r => r.request().method() === 'POST' && new URL(r.url()).pathname.endsWith('/practical-videos'))
    await trainer.getByRole('dialog').locator('button[type=submit]').click(); const response = await upload; expect(response.status()).toBe(201); const video = await response.json()
    await trainer.getByRole('dialog').locator('footer').getByRole('button', { name: 'Đóng', exact: true }).click()
    await trainer.getByRole('button', { name: 'Tải & xem bản ghi', exact: true }).last().click()
    const player = trainer.locator('video').last(); await expect.poll(() => player.evaluate(e => (e as HTMLVideoElement).readyState)).toBeGreaterThanOrEqual(2)
    await player.evaluate(async e => { const v = e as HTMLVideoElement; v.muted = true; await v.play(); v.pause(); v.currentTime = .5 })
    await trainer.locator('#evaluation-video').selectOption(String(video.id))
    await trainer.getByRole('button', { name: 'Đánh giá thực hành', exact: true }).click()
    const course = await api(trainer, 'Courses.Get', { id: legacy.courseId })
    for (let n = 0; n < (course.data.practicalChecklist as unknown[]).length; n++) await trainer.locator(`[id="items[${n}].passed"]`).selectOption('true')
    const evaluation = trainer.waitForResponse(r => r.request().method() === 'POST' && new URL(r.url()).pathname.endsWith('/practical-evaluation'))
    await trainer.getByRole('dialog').locator('button[type=submit]').click(); expect((await evaluation).status()).toBe(200)
    await trainer.getByRole('dialog').locator('footer').getByRole('button', { name: 'Đóng', exact: true }).click()
    for (const actionId of [legacy.id, secondId]) {
      await closeAction(qa, actionId)
      expect((await api(qa, 'CorrectiveActions.Get', { id: actionId })).data.status).toBe('CLOSED')
    }
    fs.writeFileSync('e2e-private/provider-20261126-legacy-cycle.json', JSON.stringify({ result: 'PASS_ISOLATED', classification: 'historical upgraded fixture plus separately labelled current second action', legacyActionId: legacy.id, secondActionId: secondId, enrollmentId: id, videoId: video.id, assertions: ['one shared linked retake cycle', 'actual quiz exhaustion LOCKED and TM reset through API', 'reset retained obligations incomplete', 'new lesson/quiz UI', 'genuine MP4 upload/playback/independent evaluation', 'both actions CLOSED after actual pass'], remaining: ['not exhaustive every multi-action/reset interleaving'] }, null, 2))
  } finally { await actors.close() }
})
