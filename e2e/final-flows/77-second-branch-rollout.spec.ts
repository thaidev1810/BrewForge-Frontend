import { test, expect, type Page } from '@playwright/test'
import fs from 'node:fs'
import process from 'node:process'
import { Actors, api } from './harness.js'

async function submit(page: Page, suffix: string, status = 200) {
  const pending = page.waitForResponse(r => r.request().method() === 'POST' && new URL(r.url()).pathname.endsWith(suffix))
  await page.getByRole('dialog').locator('button[type=submit]').click()
  const response = await pending; expect(response.status()).toBe(status)
  const result = await response.json()
  await page.getByRole('dialog').locator('footer').getByRole('button', { name: 'Đóng', exact: true }).click()
  return result
}

test('ROL01-13 second branch earns its own PRODUCT certificate before rollout and scoped sales', async ({ browser }, info) => {
  test.skip(process.env.E2E_OPERATIONS_PREFIX !== 'retest-20261125', 'Owned retained isolated graph only')
  test.setTimeout(240_000)
  const s = JSON.parse(fs.readFileSync(process.env.E2E_PRODUCT_LEDGER!, 'utf8'))
  const file = 'e2e-private/provider-20261126-second-branch.json'
  const ledger = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : { cases: {}, managerId: 0 }
  const actors = new Actors(browser, String(info.project.use.baseURL), process.env.E2E_PRODUCT_OPERATIONS)
  let stage = 'rollout and ownership'
  try {
    const rd = await actors.login('RD_MANAGER'), trainer = await actors.login('TRAINER'), admin = await actors.login('ADMIN')
    const branch = s.ids.otherBranch, id = s.ids.scopeEnrollment, pilotId = 1
    const pilot = await api(rd, 'Pilots.Get', { id: pilotId })
    expect(pilot.data.recipeVersionId).toBe(s.ids.version)
    expect((pilot.data.decision as { decision: string }).decision).toBe('ROLLOUT')
    expect((pilot.data.branches as { branchId: number }[]).map(b => b.branchId)).toEqual([s.ids.branch])
    const learner = await actors.loginGenerated('pd' + s.runId.split('_').at(-1) + '_scope', process.env.E2E_NEW_TEST_PASSWORD!, '/trainer/dashboard')
    const course = await api(trainer, 'Courses.Get', { id: s.ids.course })
    expect(course.data.courseType).toBe('PRODUCT')
    expect((await api(learner, 'Auth.Me')).data.branchId).toBe(branch)
    const username = 'rolbm_' + s.runId.split('_').at(-1)
    if (!ledger.managerId) {
      const made = await api(admin, 'Users.Create', {}, { username, password: process.env.E2E_NEW_TEST_PASSWORD!, email: username + '@example.invalid', fullName: 'Owned synthetic rollout branch manager', role: 'BRANCH_MANAGER', branchId: branch })
      expect(made.ok).toBe(true); ledger.managerId = made.data.id; fs.writeFileSync(file, JSON.stringify(ledger))
    }
    const manager = await actors.loginGenerated(username, process.env.E2E_NEW_TEST_PASSWORD!, '/store-manager/dashboard')
    const items = (course.data.practicalChecklist as { recipeStepId: number }[]).map(i => ({ recipeStepId: i.recipeStepId, lessonId: null, passed: true, note: null }))
    if ((await api(learner, 'Enrollments.Get', { id })).data.state !== 'PASSED') {
      stage = 'missing branch coverage blocked'
      const blocked = await api(rd, 'Pilots.GoLive', { id: pilotId, branchId: branch }, {})
      expect(blocked.status).toBe(409)
      expect((await api(manager, 'Pilots.GoLive', { id: pilotId, branchId: branch }, {})).status).toBe(403)
      ledger.cases.coverage = { result: 'PASS_ISOLATED', blocked: blocked.rule, otherBranchCertificateNotCounted: true }
      fs.writeFileSync(file, JSON.stringify(ledger))
      stage = 'own lessons and quiz UI'
      const modules = (await api(learner, 'Enrollments.Modules', { id })).data as unknown as { module: { lessons: { id: number }[] }; readLessonIds: number[] }[]
      for (const row of modules) for (const lesson of row.module.lessons) {
        if (row.readLessonIds.includes(lesson.id)) continue
        await learner.goto('/trainer/learning/' + id + '?lesson=' + lesson.id)
        const pending = learner.waitForResponse(r => r.request().method() === 'POST' && new URL(r.url()).pathname.endsWith('/lessons/' + lesson.id + '/complete'))
        await learner.getByRole('button', { name: 'Đánh dấu hoàn thành bài', exact: true }).click(); expect((await pending).status()).toBe(200)
      }
      if (!((await api(learner, 'Enrollments.QuizAttempts', { id })).data as unknown as { passed: boolean }[]).some(q => q.passed)) {
        await learner.goto('/trainer/learning/' + id + '/quiz')
        await expect(learner.locator('input[type=radio][value=A]').first()).toBeVisible()
        for (const radio of await learner.locator('input[type=radio][value=A]').all()) await radio.check()
        const pending = learner.waitForResponse(r => r.request().method() === 'POST' && new URL(r.url()).pathname.endsWith('/quiz-attempts'))
        await learner.getByRole('button', { name: 'Nộp bài kiểm tra', exact: true }).click(); expect((await pending).status()).toBe(200)
      }
      expect((await api(learner, 'Enrollments.EvaluatePractical', { id }, { practicalVideoId: null, items })).status).toBe(403)
      stage = 'independent genuine MP4 upload playback evaluation'
      await trainer.goto('/trainer/assessment/' + id)
      await trainer.getByRole('button', { name: 'Tải MP4 / MOV / WEBM', exact: true }).click()
      await trainer.locator('#upload-file').setInputFiles('../backend/tests/BrewForge.Api.Tests/Fixtures/synthetic-practical.mp4')
      const video = await submit(trainer, '/enrollments/' + id + '/practical-videos', 201)
      ledger.videoId = video.id; fs.writeFileSync(file, JSON.stringify(ledger))
      await trainer.getByRole('button', { name: 'Tải & xem bản ghi', exact: true }).last().click()
      const player = trainer.locator('video').last()
      await expect.poll(() => player.evaluate(e => (e as HTMLVideoElement).readyState)).toBeGreaterThanOrEqual(2)
      await player.evaluate(async e => { const v = e as HTMLVideoElement; v.muted = true; await v.play(); v.pause(); v.currentTime = .5 })
      await expect.poll(() => player.evaluate(e => (e as HTMLVideoElement).currentTime)).toBeGreaterThanOrEqual(.49)
      await trainer.locator('#evaluation-video').selectOption(String(video.id))
      await trainer.getByRole('button', { name: 'Đánh giá thực hành', exact: true }).click()
      for (let n = 0; n < items.length; n++) await trainer.locator(`[id="items[${n}].passed"]`).selectOption('true')
      const evaluated = await submit(trainer, '/enrollments/' + id + '/practical-evaluation')
      ledger.certificateId = evaluated.certificateId; fs.writeFileSync(file, JSON.stringify(ledger))
    }
    const certificate = await api(learner, 'Certificates.Get', { id: ledger.certificateId })
    expect(certificate.data.recipeVersionId).toBe(s.ids.version); expect(certificate.data.enrollmentId).toBe(id); expect(certificate.data.status).toBe('VALID')
    stage = 'second branch go live UI'
    const before = (await api(rd, 'BranchLaunchStatus.List', {}, undefined, { recipeId: s.ids.recipe })).data as unknown as { branchId: number; status: string }[]
    await rd.goto('/rd-manager/pilots/' + pilotId)
    if (before.find(l => l.branchId === branch)?.status !== 'LIVE') {
    await rd.locator('#live-branch').selectOption(String(branch))
    await rd.getByRole('button', { name: 'Mở bán', exact: true }).click()
    await submit(rd, '/pilots/' + pilotId + '/branches/' + branch + '/go-live')
    }
    await rd.reload()
    const launches = (await api(rd, 'BranchLaunchStatus.List', {}, undefined, { recipeId: s.ids.recipe })).data as unknown as { branchId: number; status: string; recipeVersionId: number }[]
    expect(launches.find(l => l.branchId === branch)?.status).toBe('LIVE')
    expect(launches.find(l => l.branchId === branch)?.recipeVersionId).toBe(s.ids.version)
    stage = 'scoped actual sales and notifications'
    const today = new Date(Date.now() + 7 * 3600_000).toISOString().slice(0, 10)
    const sale = await api(manager, 'Sales.Create', {}, { branchId: branch, recipeId: s.ids.recipe, tradingDate: today, cupsSold: 2 })
    expect(sale.ok).toBe(true); ledger.saleId = sale.data.id
    await manager.goto('/store-manager/sales'); await manager.reload()
    const rows = (await api(manager, 'Sales.List', {}, undefined, { recipeId: s.ids.recipe, from: today, to: today })).data.items as { branchId: number; recipeVersionId: number; cupsSold: number }[]
    expect(rows.some(r => r.branchId === branch && r.recipeVersionId === s.ids.version && r.cupsSold === 2)).toBe(true)
    const inbox = (await api(manager, 'Notifications.Inbox', {}, undefined, { size: 100 })).data
    expect(JSON.stringify(inbox)).toContain('Drink on sale')
    for (const width of [1440, 768, 390, 360]) {
      await rd.setViewportSize({ width, height: 1000 })
      expect(await rd.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true)
    }
    Object.assign(ledger, { result: 'PASS_ISOLATED', runtime: '5115/5177', pilotId, branchId: branch, enrollmentId: id, courseId: s.ids.course, versionId: s.ids.version, assertions: ['own branch coverage required', 'direct PRODUCT learning/quiz, independent real MP4 practical', 'new correct-version certificate', 'UI go-live and F5', 'scoped sales persisted', 'branch manager in-app launch notification'], remaining: ['external mail/push delivery separate', 'report endpoint scope covered separately'] })
    fs.writeFileSync(file, JSON.stringify(ledger, null, 2))
  } catch { throw new Error('Sanitized second-branch rollout failure at ' + stage) }
  finally { await actors.close() }
})
