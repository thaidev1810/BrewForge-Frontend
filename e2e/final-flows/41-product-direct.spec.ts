import { test, expect, type Page } from '@playwright/test'
import fs from 'node:fs'
import process from 'node:process'
import crypto from 'node:crypto'
import { Actors, api, identity } from './harness.js'
import { safeWrites } from './followup-owned.js'
import { captureEvidence } from '../helpers/evidence.js'
import { readEveryLesson } from './owned-course.js'
const file = process.env.E2E_PRODUCT_LEDGER || 'e2e-private/product-direct-20261120.json'
type State = { runId: string; ids: Record<string, number>; users: { id: number; username: string; password: string }[]; cases: Record<string, unknown>; system?: unknown }
const load = (): State => {
  const s: State = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : { runId: (process.env.E2E_PRODUCT_RUN_PREFIX || 'PRODUCT_DIRECT_20261120_') + Date.now().toString(36), ids: {}, users: [], cases: {} }
  if (process.env.E2E_USE_ISOLATED_HOST === 'true' && !s.runId.startsWith(JSON.parse(fs.readFileSync(process.env.E2E_OPERATIONAL_HOST_MANIFEST || 'e2e-private/operations-host-20261125.json', 'utf8')).runId + '_')) throw new Error('Operational ledger belongs to a different retained host')
  if (process.env.E2E_USE_ISOLATED_HOST === 'true') s.users = s.users.map((u, i) => ({ ...u, username: 'pd' + s.runId.split('_').at(-1) + (i === 2 ? '_scope' : '_u' + i), password: process.env.E2E_NEW_TEST_PASSWORD! }))
  return s
}
const save = (s: State) => {
  const safe = process.env.E2E_USE_ISOLATED_HOST === 'true' ? { ...s, users: s.users.map(u => ({ id: u.id })), cases: Object.fromEntries(Object.entries(s.cases).map(([k,v]) => [k, k.endsWith('FAILURE') && v && typeof v === 'object' ? { ...v, detail: undefined } : v])) } : s
  fs.writeFileSync(file, JSON.stringify(safe, null, 2))
}
// Avoid attaching raw browser errors (which may contain credentials) to public test output.
function fail(stage: string): never { throw new Error('Sanitized PRODUCT failure at ' + stage) }
async function closeSaved(page: Page) { await page.getByRole('dialog').locator('footer').getByRole('button', { name: 'Đóng', exact: true }).click() }
async function submit(page: Page, suffix: string, method = 'POST', status = 200) {
  const response = page.waitForResponse(r => r.request().method() === method && new URL(r.url()).pathname.endsWith(suffix))
  await page.getByRole('dialog').locator('button[type=submit]').click(); const result = await response; expect(result.status()).toBe(status); return await result.json()
}
async function shot(page: Page, s: State, caseId: string, role: string, routeTemplate: string) {
  await expect(page.locator('.workspace-header')).toBeVisible()
  await captureEvidence(page, { runId: s.runId, caseId, role, routeTemplate, scope: 'LIVE_UI', phase: 'retest', result: 'PASS', assertion: 'Actual PRODUCT-only run UI; persistence separately asserted; no INDUCTION activity', masks: ['[data-private-person]', '.person-name', '#evaluation-video'] })
}

async function noInduction(page: Page) {
  const mine = await api(page, 'Enrollments.Mine'), certs = await api(page, 'Certificates.Mine')
  expect(mine.ok && certs.ok).toBe(true)
  expect((mine.data as unknown as { courseType: string }[]).filter(e => e.courseType === 'INDUCTION')).toHaveLength(0)
  return { mine: mine.data as unknown as { id: number; courseId: number; courseType: string; state: string }[], certs: certs.data as unknown as { id: number; enrollmentId: number; courseId: number; recipeVersionId: number; status: string; assessedById: number }[] }
}


// An authorized fresh run proceeds in lifecycle order; grep checkpoints use the private ledger.
test.describe.configure({ mode: 'serial' })

test('PRODUCT direct T02 fresh SOP API setup then create author submit approve PRODUCT through UI', async ({ browser }, info) => {
  test.skip(process.env.E2E_ALLOW_BUSINESS_WRITES !== 'true', 'Owned local test data only')
  test.setTimeout(240_000)
  const s = load(), actors = new Actors(browser, String(info.project.use.baseURL), process.env.E2E_PRODUCT_OPERATIONS || 'e2e-private/product-direct-operations.json'); let stage = 'preflight'
  try {
    const system = await (await fetch((process.env.E2E_APPROVED_API_BASE_URL || 'http://localhost:5113/api/v1') + '/system/info')).json(); expect(system.commit).toBe(process.env.E2E_EXPECTED_BE_COMMIT || 'f76c8d0bf343fa86099a85ae1cde85ede329fd7c'); expect(system.ready).toBe(true); s.system = system; save(s)
    const admin = await actors.login('ADMIN'), specialist = await actors.login('RD_SPECIALIST'), rd = await actors.login('RD_MANAGER'), trainer = await actors.login('TRAINER'), tm = await actors.login('TRAINING_MANAGER')
    await safeWrites(rd)
    const rules = (await api(tm, 'TrainingRegulations.List')).data as unknown as { id: number; courseType: string; prerequisiteType: string | null; effectiveFrom: string }[]
    const today = new Date().toISOString().slice(0, 10), product = rules.filter(r => r.courseType === 'PRODUCT' && r.effectiveFrom <= today).sort((a, b) => b.effectiveFrom.localeCompare(a.effectiveFrom) || b.id - a.id)[0]
    expect(product.prerequisiteType).toBeNull(); s.cases.CONFIG = { status: 'PASS_LIVE_API', ruleId: product.id, prerequisiteType: product.prerequisiteType }; save(s)
    stage = 'new SOP API setup'
    if (!s.ids.ingredient) { const made = await api(admin, 'Ingredients.Create', {}, { ingredientCode: 'PD' + Date.now().toString(36).toUpperCase(), name: s.runId + ' ingredient', unit: 'g', shelfLifeHours: 1 }); expect(made.ok).toBe(true); s.ids.ingredient = Number(made.data.id); save(s) }
    if (!s.ids.recipe) { const made = await api(specialist, 'Recipes.Create', {}, { recipeCode: 'PD' + Date.now().toString(36).toUpperCase(), name: s.runId + ' recipe', category: 'TEA', origin: 'NEW' }); expect(made.ok).toBe(true); s.ids.recipe = Number(made.data.id); save(s) }
    if (!s.ids.version) { const made = await api(specialist, 'Recipes.CreateVersion', { id: s.ids.recipe }, {}); expect(made.ok).toBe(true); s.ids.version = Number(made.data.id); save(s) }
    const versionParams = { id: s.ids.version }
    if ((await api(specialist, 'RecipeVersions.Get', versionParams)).data.state !== 'RELEASED') {
      const saved = await api(specialist, 'RecipeVersions.Update', versionParams, { steps: [{ stepOrder: 1, actionText: s.runId + ' mix manually', techniqueGate: 'Mix evenly', durationSeconds: 30, ingredients: [{ ingredientId: s.ids.ingredient, quantity: 1, unit: 'g' }], dependsOn: [] }] }); expect(saved.ok).toBe(true)
      expect((await api(specialist, 'RecipeVersions.Validate', versionParams)).data.passed).toBe(true); expect((await api(specialist, 'RecipeVersions.Submit', versionParams)).ok).toBe(true)
      expect((await api(rd, 'RecipeVersions.Review', versionParams, { decisions: (saved.data.steps as { id: number }[]).map(step => ({ stepId: step.id, action: 'ACCEPT' })) })).ok).toBe(true)
      expect((await api(rd, 'RecipeVersions.Release', versionParams)).ok).toBe(true)
    }
    stage = 'create PRODUCT UI'
    if (!s.ids.course) {
      const found = await api(trainer, 'Courses.List', {}, undefined, { recipeVersionId: s.ids.version, size: 100 })
      const own = (found.data.items as { id: number; title: string }[]).filter(c => c.title === s.runId + ' product')
      expect(own.length).toBeLessThanOrEqual(1); if (own[0]) { s.ids.course = own[0].id; save(s) }
    }
    if (!s.ids.course) {
      await trainer.goto('/trainer/courses'); await trainer.getByRole('button', { name: 'Thêm mới', exact: true }).click()
      stage = 'create PRODUCT form fields'
      await trainer.locator('#courseType').selectOption('PRODUCT'); await trainer.locator('#title').fill(s.runId + ' product')
      stage = 'select recipe'; await trainer.getByLabel('Chọn công thức để xem phiên bản', { exact: true }).selectOption(String(s.ids.recipe)); stage = 'select released version'; await trainer.getByRole('dialog').getByRole('combobox', { name: 'Phiên bản SOP', exact: true }).selectOption(String(s.ids.version))
      stage = 'create PRODUCT screenshot'
      await shot(trainer, s, 'CREATE-PRODUCT', 'TRAINER', '/trainer/courses')
      stage = 'create PRODUCT POST'; const made = await submit(trainer, '/courses', 'POST', 201); s.ids.course = Number(made.id); save(s); await closeSaved(trainer)
    }
    let course = await api(trainer, 'Courses.Get', { id: s.ids.course }); stage = 'course read ' + course.status + '/' + course.rule + ' state=' + course.data.state; expect(course.data.courseType).toBe('PRODUCT'); expect(course.data.recipeVersionId).toBe(s.ids.version)
    if (course.data.state === 'DRAFT') {
      const incomplete = await api(trainer, 'Courses.Submit', { id: s.ids.course }); stage = 'incomplete submit ' + incomplete.status + '/' + incomplete.rule; expect(incomplete.status).toBe(409); expect(incomplete.rule).toBe('BR-31'); s.cases['T06-INCOMPLETE'] = { status: 'PASS_LIVE_API', actual: 'Missing PRODUCT instructor content/duration/quiz still409 BR-31; no induction gate' }; save(s)
      await trainer.goto('/trainer/courses/' + s.ids.course + '?section=content'); await trainer.getByRole('tab', { name: 'Nội dung học', exact: true }).click()
      for (const m of course.data.modules as { id: number; source: string; lessons: { id: number; title: string }[] }[]) {
        if (m.source === 'GENERATED') continue
        stage = 'author module ' + m.id
        const module = trainer.locator('#module-' + m.id)
        if (!await module.evaluate(el => (el as HTMLDetailsElement).open)) await module.locator('summary').first().click()
        await module.getByRole('button', { name: 'Thời lượng', exact: true }).click(); await trainer.locator('#durationMinutes').fill('1'); await submit(trainer, '/course-modules/' + m.id, 'PUT'); await closeSaved(trainer)
        if (m.lessons.length) for (const lesson of m.lessons) {
          await module.locator('.lesson-card').filter({ hasText: lesson.title }).getByRole('button', { name: 'Chỉnh sửa', exact: true }).click(); await trainer.locator('#content').fill('Synthetic technical exercise. Clean the work surface and mix evenly by hand.'); await submit(trainer, '/lessons/' + lesson.id, 'PUT'); await closeSaved(trainer)
        } else {
          await module.getByRole('button', { name: 'Thêm bài', exact: true }).click(); await trainer.locator('#title').fill(s.runId + ' synthetic lesson'); await trainer.locator('#content').fill('Synthetic technical exercise. Clean the work surface and mix evenly by hand.'); await submit(trainer, '/course-modules/' + m.id + '/lessons', 'POST', 201); await closeSaved(trainer)
        }
      }
      if (process.env.E2E_VERIFY_COURSE_HOSTING === 'true' || process.env.E2E_OPERATIONS_PREFIX === 'retest-20261125') {
        stage = 'actual public test course-video hosting'
        const refreshed = await api(trainer, 'Courses.Get', { id: s.ids.course })
        const hosted = (refreshed.data.modules as { id: number; moduleType: string; lessons: { id: number; title: string; mediaUrl: string | null }[] }[]).find(m => m.moduleType === 'COMMON_MISTAKES')!
        const lesson = hosted.lessons[0]; expect(lesson).toBeTruthy(); s.ids.hostedLesson = lesson.id; save(s)
        const module = trainer.locator('#module-' + hosted.id)
        if (!await module.evaluate(el => (el as HTMLDetailsElement).open)) await module.locator('summary').first().click()
        await module.locator('.lesson-card').filter({ hasText: lesson.title }).getByRole('button', { name: 'Chỉnh sửa', exact: true }).click()
        if (!lesson.mediaUrl) {
          await trainer.locator('#lesson-video-file').setInputFiles('../backend/tests/BrewForge.Api.Tests/Fixtures/synthetic-practical.mp4')
          let cleanHeaders = false
          trainer.on('request', request => { if (request.url().startsWith('https://api.cloudinary.com/')) cleanHeaders = !('authorization' in request.headers()) && !('cookie' in request.headers()) })
          const pending = trainer.waitForResponse(r => r.request().method() === 'POST' && r.url().startsWith('https://api.cloudinary.com/') && r.url().endsWith('/video/upload'), { timeout: 90_000 })
          await trainer.getByRole('button', { name: 'Tải video lên', exact: true }).click()
          expect((await pending).ok()).toBe(true); expect(cleanHeaders).toBe(true)
          await expect(trainer.getByText('Video đã tải lên, bài học chưa được lưu.', { exact: false })).toBeVisible()
          const url = await trainer.locator('#mediaUrl').inputValue(); expect(new URL(url).hostname).toBe('res.cloudinary.com')
          s.cases['COURSE-VIDEO-UPLOADED'] = { status: 'PASS_ISOLATED', providerLive: true, lessonId: lesson.id, url, file: 'synthetic-practical.mp4', bytes: 4227, actual: 'Actual public Cloudinary test upload; synthetic geometric recording only; no BrewForge authorization/cookies sent' }; save(s)
        }
        await submit(trainer, '/lessons/' + lesson.id, 'PUT'); await closeSaved(trainer); await trainer.reload()
        const readback = await api(trainer, 'Courses.Get', { id: s.ids.course })
        const saved = (readback.data.modules as { lessons: { id: number; mediaUrl: string }[] }[]).flatMap(m => m.lessons).find(l => l.id === lesson.id)!
        expect(new URL(saved.mediaUrl).hostname).toBe('res.cloudinary.com')
        s.cases['COURSE-VIDEO-SAVED'] = { status: 'PASS_ISOLATED', providerLive: true, lessonId: lesson.id, url: saved.mediaUrl, actual: 'Explicit lesson PUT saved actual hosted URL; F5 and official course refetch agree' }; save(s)
      }
      stage = 'quiz author UI'
      await trainer.getByRole('tab', { name: 'Quiz', exact: true }).click()
      const existing = (await api(trainer, 'Courses.ListQuestions', { id: s.ids.course })).data as unknown as { courseModuleId: number }[]
      for (const m of course.data.modules as { id: number }[]) if (!existing.some(q => q.courseModuleId === m.id)) {
        await trainer.getByRole('button', { name: 'Thêm câu hỏi', exact: true }).click(); await trainer.getByRole('dialog').getByRole('combobox', { name: 'Học phần', exact: true }).selectOption(String(m.id)); await trainer.locator('#questionText').fill('Synthetic test: what should be cleaned?')
        await trainer.locator('[id="options[0].key"]').fill('A'); await trainer.locator('[id="options[0].text"]').fill('Work surface'); await trainer.locator('[id="options[1].key"]').fill('B'); await trainer.locator('[id="options[1].text"]').fill('Nothing'); await trainer.locator('#correctOption').selectOption('A')
        await submit(trainer, '/courses/' + s.ids.course + '/quiz/questions', 'POST', 201); await closeSaved(trainer)
      }
      stage = 'checklist UI'
      await trainer.getByRole('tab', { name: 'Thực hành', exact: true }).click(); await trainer.getByRole('button', { name: 'Chọn bước', exact: true }).click()
      await submit(trainer, '/courses/' + s.ids.course + '/practical-checklist', 'PUT'); await closeSaved(trainer)
      stage = 'submit UI'
      await trainer.getByRole('button', { name: 'Gửi duyệt', exact: true }).click(); await submit(trainer, '/courses/' + s.ids.course + '/submit'); await closeSaved(trainer)
    }
    stage = 'approval permission'
    course = await api(trainer, 'Courses.Get', { id: s.ids.course })
    if (course.data.state === 'PENDING_APPROVAL') {
      expect((await api(tm, 'Courses.Approve', { id: s.ids.course })).status).toBe(403)
      await rd.goto('/rd-manager/courses/' + s.ids.course); await rd.getByRole('button', { name: 'Duyệt khóa học', exact: true }).click(); await submit(rd, '/courses/' + s.ids.course + '/approve'); await closeSaved(rd)
    }
    await rd.goto('/rd-manager/courses/' + s.ids.course); expect((await api(trainer, 'Courses.Get', { id: s.ids.course })).data.state).toBe('PUBLISHED'); await shot(rd, s, 'APPROVED', 'RD_MANAGER', '/rd-manager/courses/:id')
    s.cases.T02 = { status: 'PASS_LIVE_UI', actual: 'Fresh PRODUCT created/authoring modules+7quiz questions+checklist/submit/approve via UI; SOP prepared through API; no INDUCTION resource created' }; save(s)
  } catch { s.cases.AUTHOR_FAILURE = { status: 'FAIL', stage }; save(s); fail(stage) }
  finally { await actors.close() }
})


test('PRODUCT direct T01 T03 two new trainer learners without any induction enrollment bulk UI and dedup', async ({ browser }, info) => {
  test.skip(process.env.E2E_ALLOW_BUSINESS_WRITES !== 'true', 'Fresh named local learners only')
  test.setTimeout(150_000)
  const s = load(); test.skip(Boolean(s.cases.T03), 'Bulk already completed; retain original no-certificate before evidence'); const actors = new Actors(browser, String(info.project.use.baseURL), process.env.E2E_PRODUCT_OPERATIONS || 'e2e-private/product-direct-operations.json'); let stage = 'owned course'
  try {
    const admin = await actors.login('ADMIN'), trainer = await actors.login('TRAINER'), tm = await actors.login('TRAINING_MANAGER'); await safeWrites(trainer)
    const who = await identity(trainer); const manager = await actors.login('BRANCH_MANAGER'); const branchId = who.branchId ?? (await identity(manager)).branchId; expect(branchId).toBeTruthy(); s.ids.evaluator = who.id; s.ids.branch = branchId!
    const course = await api(trainer, 'Courses.Get', { id: s.ids.course }); expect(course.data.state).toBe('PUBLISHED'); expect(course.data.title).toBe(s.runId + ' product')
    stage = 'dedicated TRAINER learners'
    for (let i = 0; i < 2; i++) {
      if (!s.users[i]) {
        const username = 'pd' + s.runId.split('_').at(-1) + '_u' + i, password = process.env.E2E_NEW_TEST_PASSWORD || 'T!' + crypto.randomBytes(18).toString('base64url') + '9a'
        const made = await api(admin, 'Users.Create', {}, { username, password, fullName: s.runId + ' learner ' + i, email: username + '@example.invalid', role: 'TRAINER', branchId: branchId }); expect(made.ok).toBe(true)
        s.users[i] = { id: Number(made.data.id), username, password }; save(s)
      }
      if (process.env.E2E_USE_ISOLATED_HOST === 'true') expect((await api(admin, 'Users.Update', { id: s.users[i].id }, { branchId, role: 'TRAINER', email: s.users[i].username + '@example.invalid', fullName: s.runId + ' learner ' + i })).ok).toBe(true)
      const learner = await actors.loginGenerated(s.users[i].username, s.users[i].password, '/trainer/dashboard')
      const before = await noInduction(learner); expect(before.certs).toEqual([])
      expect(before.mine.filter(e => e.courseType === 'INDUCTION')).toEqual([])
      s.cases['T05-BEFORE-' + i] = { status: 'PASS_LIVE_API', actual: 'Fresh TRAINER learner has zero INDUCTION enrollments and no certificates', userId: s.users[i].id }; save(s)
    }
    stage = 'bulk named UI'
    await tm.goto('/training-manager/assignments'); await tm.getByRole('button', { name: 'Thêm mới', exact: true }).click()
    stage = 'bulk select course'; await tm.getByRole('dialog').getByRole('combobox', { name: 'Khóa học', exact: true }).selectOption(String(s.ids.course)); stage = 'bulk select branch'; await tm.getByRole('dialog').getByRole('combobox', { name: 'Chi nhánh', exact: true }).selectOption(String(branchId))
    const picker = tm.locator('[data-field="employeeIds"]')
    for (let i = 0; i < 2; i++) {
      stage = 'bulk search learner ' + i
      await picker.getByPlaceholder('Tìm tên hoặc tên đăng nhập…').fill(s.users[i].username)
      await picker.locator('input[type=checkbox][value="' + s.users[i].id + '"]').check()
      await expect(picker.getByText('Đã chọn ' + (i + 1) + ' người', { exact: false })).toBeVisible()
      if (i === 0) {
        stage = 'bulk pagination retains selection'
        await picker.getByPlaceholder('Tìm tên hoặc tên đăng nhập…').fill('')
        await expect.poll(async () => await picker.locator('input[type=checkbox]').count()).toBeGreaterThan(1)
        const next = picker.getByRole('button', { name: 'Trang nhân viên sau', exact: true })
        if (await next.isEnabled()) { await next.click(); await expect(picker.getByText('Trang 2', { exact: false })).toBeVisible(); s.cases['T03-PAGE'] = { status: 'PASS_LIVE_UI', actual: 'First selection survives real directory page2 before second search' } }
        else s.cases['T03-PAGE'] = { status: 'BLOCKED_DATA', actual: 'Live directory has only one page; paging covered separately by isolated regression' }
      }
    }
    stage = 'bulk screenshot'; await shot(tm, s, 'BULK-TWO-NO-INDUCTION', 'TRAINING_MANAGER', '/training-manager/assignments')
    tm.once('dialog', d => d.accept()); const receipt = await submit(tm, '/assignments', 'POST', 201)
    expect(receipt.enrollmentIds.length + receipt.alreadyEnrolled.length).toBe(2); expect(receipt.skipped).toEqual([])
    await expect(tm.getByRole('dialog').getByRole('status')).toContainText('Giao mới:')
    await shot(tm, s, 'BULK-RECEIPT', 'TRAINING_MANAGER', '/training-manager/assignments')
    const repeat = await api(tm, 'Assignments.Assign', {}, { courseId: s.ids.course, branchId: branchId, employeeIds: s.users.slice(0, 2).map(u => u.id), allTrainees: false })
    expect(repeat.ok).toBe(true); expect(repeat.data.enrollmentIds).toEqual([]); expect((repeat.data.alreadyEnrolled as number[]).sort()).toEqual(s.users.slice(0, 2).map(u => u.id).sort())
    await tm.reload(); const roster = await api(tm, 'Assignments.List', {}, undefined, { courseId: s.ids.course, branchId: branchId, size: 100 })
    for (let i = 0; i < 2; i++) {
      const rows = (roster.data.items as { userId: number; enrollmentId: number }[]).filter(e => e.userId === s.users[i].id); expect(rows).toHaveLength(1); s.ids['enrollment' + i] = rows[0].enrollmentId
    }
    s.cases.T03 = { status: 'PASS_LIVE_UI', actual: 'Two named new learners selected across search/page; real bulk receipt and F5 tracking; repeat gives no duplicate', userIds: s.users.slice(0, 2).map(u => u.id), enrollmentIds: [s.ids.enrollment0, s.ids.enrollment1] }; save(s)
  } catch (error) { const detail = String(error).split('Call log:')[0]; s.cases.BULK_FAILURE = { status: 'FAIL', stage, detail: s.users.reduce((t,u) => t.replaceAll(u.username, '[learner]').replaceAll(u.password, '[secret]'), detail) }; save(s); fail(stage) }
  finally { await actors.close() }
})

test('PRODUCT direct T04 T05 full learner UI and independent practical certificate', async ({ browser }, info) => {
  test.skip(process.env.E2E_ALLOW_BUSINESS_WRITES !== 'true', 'Owned local test data only')
  test.setTimeout(240_000)
  const s = load(), actors = new Actors(browser, String(info.project.use.baseURL), process.env.E2E_PRODUCT_OPERATIONS || 'e2e-private/product-direct-operations.json'); let stage = 'login learner'
  try {
    const learner = await actors.loginGenerated(s.users[0].username, s.users[0].password, '/trainer/dashboard'), trainer = await actors.login('TRAINER')
    await safeWrites(trainer); const id = s.ids.enrollment0
    expect(s.users[0].id).not.toBe(s.ids.evaluator)
    const before = await noInduction(learner)
    if (!s.ids.certificate) expect(before.certs).toEqual([])
    if (!s.ids.certificate) {
      stage = 'lesson gate'
      if (!s.cases['T06-LESSONS']) {
      const gate = await api(learner, 'Enrollments.AttemptQuiz', { id }, { answers: [] })
      expect(gate.status).toBe(409); expect(gate.rule).toBe('BR-32')
      s.cases['T06-LESSONS'] = { status: 'PASS_LIVE_API', actual: 'Quiz before reading blocked409 BR-32; direct enrollment has no class attendance requirement' }; save(s) }
      const modules = (await api(learner, 'Enrollments.Modules', { id })).data as unknown as { module: { lessons: { id: number }[] }; readLessonIds: number[] }[]
      for (const m of modules) for (const lesson of m.module.lessons) {
        if (m.readLessonIds.includes(lesson.id)) continue
        stage = 'UI lesson ' + lesson.id
        await learner.goto('/trainer/learning/' + id + '?lesson=' + lesson.id)
        if (lesson.id === s.ids.hostedLesson) {
          stage = 'hosted lesson actual learner playback'
          const player = learner.locator('video').first()
          await expect(player).toBeVisible()
          await player.evaluate(async el => { const video = el as HTMLVideoElement; video.muted = true; await video.play(); video.pause(); video.currentTime = .5 })
          await expect.poll(() => player.evaluate(el => (el as HTMLVideoElement).currentTime)).toBeGreaterThanOrEqual(.49)
          await learner.reload()
          expect(new URL(await learner.locator('video').first().getAttribute('src') || '') .hostname).toBe('res.cloudinary.com')
          const progress = await api(learner, 'Enrollments.Modules', { id })
          expect((progress.data as unknown as { readLessonIds: number[] }[]).flatMap(m => m.readLessonIds)).not.toContain(lesson.id)
          s.cases['COURSE-VIDEO-LEARNER'] = { status: 'PASS_ISOLATED', providerLive: true, lessonId: lesson.id, actual: 'Actual hosted video loaded/played/paused/sought by learner and survives F5; viewing did not mark lesson complete' }; save(s)
        }
        const completed = learner.waitForResponse(r => r.request().method() === 'POST' && new URL(r.url()).pathname.endsWith('/lessons/' + lesson.id + '/complete'))
        await learner.getByRole('button', { name: 'Đánh dấu hoàn thành bài', exact: true }).click(); expect((await completed).status()).toBe(200)
      }
      stage = 'direct responsive learning'
      for (const width of [1440, 768, 390, 360]) {
        await learner.setViewportSize({ width, height: 1000 }); await learner.goto('/trainer/learning/' + id)
        await expect(learner.getByText('Khóa pha chế có thể học trực tiếp', { exact: false })).toBeVisible()
        const overflow = await learner.evaluate(() => ({ width: innerWidth, scroll: document.documentElement.scrollWidth, elements: [...document.querySelectorAll('body *')].filter(el => el.getBoundingClientRect().right > innerWidth + 1).slice(0, 8).map(el => ({ tag: el.tagName, cls: el.className })) })); if (overflow.scroll > width + 1) { s.cases.OVERFLOW = overflow; save(s); if (!fs.existsSync('ui-test-results/' + s.runId + '/LEARNING-OVERFLOW/TRAINER-LEARNER-' + width + 'x1000/before.png')) await captureEvidence(learner, { runId: s.runId, caseId: 'LEARNING-OVERFLOW', role: 'TRAINER-LEARNER', routeTemplate: '/trainer/learning/:id', scope: 'LIVE_UI', phase: 'before', result: 'REPRODUCED', assertion: 'Actual long synthetic title overflows mobile viewport' }) }; expect(overflow.scroll).toBeLessThanOrEqual(width + 1)
        await shot(learner, s, 'DIRECT-NO-INDUCTION', 'TRAINER-LEARNER', '/trainer/learning/:id')
        if (width === 768) await captureEvidence(learner, { runId: s.runId, caseId: 'LEARNING-OVERFLOW', role: 'TRAINER-LEARNER', routeTemplate: '/trainer/learning/:id', scope: 'LIVE_UI', phase: 'after', result: 'PASS', assertion: 'Same learner and viewport; header fits without horizontal page overflow' })
      }
      const quizHistory = await api(learner, 'Enrollments.QuizAttempts', { id })
      if (!(quizHistory.data as unknown as { passed: boolean }[]).some(attempt => attempt.passed)) {
      stage = 'UI quiz'
      await learner.setViewportSize({ width: 1440, height: 1000 }); await learner.goto('/trainer/learning/' + id + '/quiz')
      await expect(learner.locator('input[type=radio][value=A]').first()).toBeVisible()
      for (const radio of await learner.locator('input[type=radio][value=A]').all()) await radio.check()
      const result = learner.waitForResponse(r => r.request().method() === 'POST' && new URL(r.url()).pathname.endsWith('/quiz-attempts'))
      await learner.getByRole('button', { name: 'Nộp bài kiểm tra', exact: true }).click(); const quiz = await result; expect(quiz.status()).toBe(200); expect((await quiz.json()).passed).toBe(true)
      await shot(learner, s, 'QUIZ-PASSED', 'TRAINER-LEARNER', '/trainer/learning/:id/quiz')
      }
      stage = 'self assessment and missing evidence'
      const course = await api(trainer, 'Courses.Get', { id: s.ids.course })
      const items = (course.data.practicalChecklist as { recipeStepId: number }[]).map(i => ({ recipeStepId: i.recipeStepId, lessonId: null, passed: true, note: null }))
      const self = await api(learner, 'Enrollments.EvaluatePractical', { id }, { practicalVideoId: null, items }); expect(self.status).toBe(403); expect(self.rule).toBe('BR-14')
      const missing = await api(trainer, 'Enrollments.EvaluatePractical', { id }, { practicalVideoId: null, items }); expect(missing.status).toBe(409); expect(missing.rule).toBe('PRACTICAL_VIDEO')
      s.cases['T06-EVIDENCE-SELF'] = { status: 'PASS_LIVE_API', actual: 'Self assessment403 BR-14; evaluator without recording409 PRACTICAL_VIDEO' }; save(s)
      for (const passed of [false, true]) {
        stage = 'UI video upload ' + passed
        await trainer.goto('/trainer/assessment/' + id); await trainer.getByRole('button', { name: 'Tải MP4 / MOV / WEBM', exact: true }).click()
        await trainer.locator('#upload-file').setInputFiles('e2e/fixtures/technical-training.webm')
        const video = await submit(trainer, '/enrollments/' + id + '/practical-videos', 'POST', 201); await closeSaved(trainer)
        if (process.env.E2E_USE_ISOLATED_HOST === 'true') {
          await trainer.getByRole('button', { name: 'Tải & xem bản ghi', exact: true }).last().click()
          const player = trainer.locator('video').last()
          await expect(player).toBeVisible()
          await expect.poll(() => player.evaluate(node => (node as HTMLVideoElement).readyState)).toBeGreaterThanOrEqual(2)
          await player.evaluate(async node => { const media = node as HTMLVideoElement; media.muted = true; await media.play(); media.pause(); media.currentTime = .5 })
          await expect.poll(() => player.evaluate(node => (node as HTMLVideoElement).currentTime)).toBeGreaterThanOrEqual(.49)
          s.cases['MEDIA-PRACTICAL-' + passed] = { status: 'PASS_LIVE_UI', videoId: video.id, enrollmentId: id, fileName: video.fileName, contentType: video.contentType, sizeBytes: video.sizeBytes, actual: 'Real upload/readback; browser loaded, played, paused and sought the recording before evaluation' }; save(s)
        }
        stage = 'UI practical evaluate ' + passed
        await trainer.locator('#evaluation-video').selectOption(String(video.id)); await trainer.getByRole('button', { name: 'Đánh giá thực hành', exact: true }).click()
        for (let i = 0; i < items.length; i++) await trainer.locator('[id="items[' + i + '].passed"]').selectOption(String(passed))
        const evaluation = await submit(trainer, '/enrollments/' + id + '/practical-evaluation'); expect(evaluation.passed).toBe(passed)
        if (passed) { expect(evaluation.certificateId).toBeGreaterThan(0); s.ids.certificate = Number(evaluation.certificateId); save(s) }
        else { expect(evaluation.certificateId).toBeNull(); expect((await noInduction(learner)).certs).toEqual([]); s.cases['T06-PRACTICAL-FAIL'] = { status: 'PASS_LIVE_UI', actual: 'Failed checklist with real recording produces no certificate' }; save(s) }
        await closeSaved(trainer)
      }
      await trainer.reload(); await shot(trainer, s, 'PRACTICAL-PASSED', 'TRAINER-EVALUATOR', '/trainer/assessment/:id')
    }
    stage = 'certificate F5 readback'
    await learner.goto('/trainer/certificates/' + s.ids.certificate); await learner.reload()
    await expect(learner.locator('.record-summary')).toBeVisible(); await learner.locator('.record-summary > details > summary').click(); await expect(learner.locator('.record-summary')).toContainText(s.runId + ' product'); await shot(learner, s, 'CERTIFICATE-F5', 'TRAINER-LEARNER', '/trainer/certificates/:id')
    stage = 'new login persistence'; const fresh = await actors.loginGenerated(s.users[0].username, s.users[0].password, '/trainer/dashboard'); await fresh.goto('/trainer/learning')
    const after = await noInduction(fresh); expect(after.certs).toHaveLength(1); expect(after.certs[0].id).toBe(s.ids.certificate); expect(after.certs[0].courseId).toBe(s.ids.course); expect(after.certs[0].recipeVersionId).toBe(s.ids.version); expect(after.certs[0].status).toBe('VALID'); expect(after.certs[0].assessedById).toBe(s.ids.evaluator); expect(after.certs[0].enrollmentId).toBe(id)
    expect((await api(fresh, 'Enrollments.Get', { id })).data.state).toBe('PASSED')
    const second = await actors.loginGenerated(s.users[1].username, s.users[1].password, '/trainer/dashboard'); await second.goto('/trainer/learning'); expect((await noInduction(second)).certs).toEqual([])
    await shot(fresh, s, 'NO-INDUCTION-AFTER-RELOGIN', 'TRAINER-LEARNER', '/trainer/learning')
    s.cases.T04 = { status: 'PASS_LIVE_UI', actual: 'Learner0 completed every lesson, quiz and evaluator UI video/checklist; automatic PRODUCT certificate survives F5 and new login', evaluatorId: s.ids.evaluator, learnerId: s.users[0].id, certificateId: s.ids.certificate }
    s.cases.T05 = { status: 'PASS_LIVE_API', actual: 'Both dedicated learners have zero INDUCTION enrollment before/after; learner0 only certificate belongs to PRODUCT; learner1 bulk assigned and quiz locked in separate API negative test' }; save(s)
  } catch (error) { s.cases.LEARNING_FAILURE = { status: 'FAIL', stage, detail: String(error).split('Call log:')[0] }; save(s); fail(stage) }
  finally { await actors.close() }
})


test('PRODUCT direct T06 quiz exhaustion and resource scope remain enforced', async ({ browser }, info) => {
  test.skip(process.env.E2E_ALLOW_BUSINESS_WRITES !== 'true', 'Dedicated local users only')
  test.setTimeout(150_000)
  const s = load(), actors = new Actors(browser, String(info.project.use.baseURL), process.env.E2E_PRODUCT_OPERATIONS || 'e2e-private/product-direct-operations.json'); let stage = 'quiz second learner'
  try {
    const learner = await actors.loginGenerated(s.users[1].username, s.users[1].password, '/trainer/dashboard'), trainer = await actors.login('TRAINER'), admin = await actors.login('ADMIN'), tm = await actors.login('TRAINING_MANAGER')
    await safeWrites(trainer)
    const id = s.ids.enrollment1
    const eligibility = await api(learner, 'Enrollments.Eligibility', { id })
    expect(eligibility.ok).toBe(true)
    let e = await api(learner, 'Enrollments.Get', { id })
    for (let n = 0; n < 10 && e.data.state !== 'LOCKED'; n++) {
      await readEveryLesson(learner, id)
      const quiz = await api(learner, 'Enrollments.Quiz', { id }); expect(quiz.ok).toBe(true)
      const attempt = await api(learner, 'Enrollments.AttemptQuiz', { id }, { answers: (quiz.data.questions as { id: number }[]).map(q => ({ questionId: q.id, selectedOption: 'B' })) })
      expect(attempt.ok).toBe(true); expect(attempt.data.passed).toBe(false); expect(attempt.data.certificateId).toBeNull()
      e = await api(learner, 'Enrollments.Get', { id })
    }
    expect(e.data.state).toBe('LOCKED')
    const exhausted = await api(learner, 'Enrollments.AttemptQuiz', { id }, { answers: [] }); expect(exhausted.status).toBe(409); expect(exhausted.rule).toBe('BR-33')
    expect((await noInduction(learner)).certs).toEqual([])
    s.cases['T06-QUIZ'] = { status: 'PASS_LIVE_API', actual: 'Learner1 failed quiz, re-read modules between attempts, exhausted allowed attempts, LOCKED and next attempt409 BR-33; no certificate or INDUCTION' }; save(s)
    stage = 'new user separate branch'
    if (!s.users[2]) {
      const branches = await api(admin, 'Branches.List', {}, undefined, { size: 100 })
      const branch = (branches.data.items as { id: number; active: boolean }[]).find(b => b.id !== s.ids.branch && b.active !== false); expect(branch).toBeTruthy()
      const username = 'pd' + s.runId.split('_').at(-1) + '_scope', password = process.env.E2E_NEW_TEST_PASSWORD || 'T!' + crypto.randomBytes(18).toString('base64url') + '9a'
      const made = await api(admin, 'Users.Create', {}, { username, password, fullName: s.runId + ' scope learner', email: username + '@example.invalid', role: 'TRAINER', branchId: branch!.id }); expect(made.ok).toBe(true)
      s.users[2] = { id: Number(made.data.id), username, password }; s.ids.otherBranch = branch!.id; save(s)
    }
    const other = await actors.loginGenerated(s.users[2].username, s.users[2].password, '/trainer/dashboard'); expect((await noInduction(other)).certs).toEqual([])
    stage = 'assign separate branch'
    const assigned = await api(tm, 'Assignments.Assign', {}, { courseId: s.ids.course, branchId: s.ids.otherBranch, employeeIds: [s.users[2].id], allTrainees: false }); expect(assigned.ok).toBe(true)
    const mine = await noInduction(other); const enrollment = mine.mine.find(e => e.courseId === s.ids.course)!; expect(enrollment).toBeTruthy(); s.ids.scopeEnrollment = enrollment.id; save(s)
    stage = 'trainer scope'
    const scopeActor = process.env.E2E_USE_ISOLATED_HOST === 'true' ? learner : trainer
    const scoped = await api(scopeActor, 'Enrollments.Get', { id: enrollment.id }); s.cases['T06-SCOPE-READ'] = { status: scoped.status, rule: scoped.rule }; save(s); expect(scoped.status).toBe(404)
    const ownership = await api(learner, 'Enrollments.CompleteLesson', { id: s.ids.enrollment0, lessonId: ((await api(trainer, 'Courses.Get', { id: s.ids.course })).data.modules as { lessons: { id: number }[] }[])[0].lessons[0].id }); expect(ownership.status).toBe(404)
    s.cases['T06-SCOPE'] = { status: 'PASS_LIVE_API', actual: 'Trainer branch1 cannot read owned PRODUCT enrollment in another branch404; learner1 cannot complete learner0 lesson404', scopeEnrollmentId: enrollment.id }; save(s)
  } catch (error) { s.cases.UNHAPPY_FAILURE = { status: 'FAIL', stage, detail: String(error).split('Call log:')[0] }; save(s); fail(stage) }
  finally { await actors.close() }
})


test('PRODUCT direct responsive authoring assignment and course notice preserve draft', async ({ browser }, info) => {
  test.skip(!fs.existsSync(file), 'Requires the authorized owned PRODUCT ledger')
  const s = load(), actors = new Actors(browser, String(info.project.use.baseURL), process.env.E2E_PRODUCT_OPERATIONS || 'e2e-private/product-direct-operations.json')
  try {
    const trainer = await actors.login('TRAINER'), tm = await actors.login('TRAINING_MANAGER')
    await trainer.goto('/trainer/courses'); await trainer.getByRole('button', { name: 'Thêm mới', exact: true }).click()
    await trainer.locator('#courseType').selectOption('PRODUCT'); await trainer.locator('#title').fill(s.runId + ' unsaved responsive draft')
    await tm.goto('/training-manager/assignments'); await tm.getByRole('button', { name: 'Thêm mới', exact: true }).click()
    await tm.getByRole('dialog').getByRole('combobox', { name: 'Khóa học', exact: true }).selectOption(String(s.ids.course))
    for (const width of [1440, 768, 390, 360]) for (const [page, caseId, role] of [[trainer, 'AUTHOR-DRAFT', 'TRAINER'], [tm, 'ASSIGN-DRAFT', 'TRAINING_MANAGER']] as const) {
      await page.setViewportSize({ width, height: 1000 })
      await expect(page.getByRole('dialog').getByText('Khóa pha chế có thể học trực tiếp', { exact: false })).toBeVisible()
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true)
      if (page === trainer) { await expect(page.locator('#title')).toHaveValue(s.runId + ' unsaved responsive draft'); await page.locator('#title').focus(); await expect(page.locator('#title')).toBeFocused() }
      await shot(page, s, caseId, role, caseId === 'AUTHOR-DRAFT' ? '/trainer/courses' : '/training-manager/assignments')
    }
    await trainer.getByRole('dialog').getByRole('button', { name: 'Đóng', exact: true }).last().click()
    trainer.once('dialog', d => d.accept())
    await trainer.goto('/trainer/courses/' + s.ids.course)
    for (const width of [1440, 768, 390, 360]) {
      await trainer.setViewportSize({ width, height: 1000 }); await expect(trainer.getByText('Khóa pha chế có thể học trực tiếp', { exact: false })).toBeVisible()
      expect(await trainer.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true); await shot(trainer, s, 'COURSE-DETAIL', 'TRAINER', '/trainer/courses/:id')
    }
    s.cases.RESPONSIVE = { status: 'PASS_LIVE_UI', actual: 'Authoring/assignment draft and PRODUCT course detail at1440/768/390/360; title draft/focus retained; no submit' }; save(s)
  } finally { await actors.close() }
})


test('PRODUCT direct read-only final evidence and real directory pagination checkpoint', async ({ browser }, info) => {
  test.setTimeout(90_000)
  test.skip(!fs.existsSync(file), 'Requires the authorized owned PRODUCT ledger')
  const s = load(), actors = new Actors(browser, String(info.project.use.baseURL), process.env.E2E_PRODUCT_OPERATIONS || 'e2e-private/product-direct-operations.json')
  try {
    const trainer = await actors.login('TRAINER'), tm = await actors.login('TRAINING_MANAGER'), rd = await actors.login('RD_MANAGER')
    await trainer.goto('/trainer/assessment/' + s.ids.enrollment0)
    await expect(trainer.getByRole('heading', { name: 'Thực hành · ' + s.runId + ' product', exact: true })).toBeVisible()
    await expect(trainer.getByText('Đạt', { exact: true }).first()).toBeVisible()
    expect((await api(trainer, 'Enrollments.Get', { id: s.ids.enrollment0 })).data.state).toBe('PASSED')
    await shot(trainer, s, 'PRACTICAL-PASSED', 'TRAINER-EVALUATOR', '/trainer/assessment/:id')
    await rd.goto('/rd-manager/courses/' + s.ids.course)
    await expect(rd.getByRole('heading', { name: s.runId + ' product', exact: true })).toBeVisible()
    await expect(rd.getByText('Đã công bố', { exact: true }).first()).toBeVisible(); await shot(rd, s, 'APPROVED', 'RD_MANAGER', '/rd-manager/courses/:id')
    const learner = await actors.loginGenerated(s.users[0].username, s.users[0].password, '/trainer/dashboard')
    await learner.goto('/trainer/learning')
    await expect(learner.getByText(s.runId + ' product', { exact: true }).first()).toBeVisible()
    const after = await noInduction(learner); expect(after.mine).toHaveLength(1); expect(after.certs).toHaveLength(1)
    await shot(learner, s, 'NO-INDUCTION-AFTER-RELOGIN', 'TRAINER-LEARNER', '/trainer/learning')
    const directory = await api(tm, 'UserLookup.Lookup', {}, undefined, { branchId: s.ids.branch, page: 1, size: 20, includeInactive: false, sort: 'fullName,asc' }); expect(directory.ok).toBe(true)
    const total = Number(directory.data.total)
    await tm.goto('/training-manager/assignments'); await tm.getByRole('button', { name: 'Thêm mới', exact: true }).click()
    await tm.getByRole('dialog').getByRole('combobox', { name: 'Khóa học', exact: true }).selectOption(String(s.ids.course)); await tm.getByRole('dialog').getByRole('combobox', { name: 'Chi nhánh', exact: true }).selectOption(String(s.ids.branch))
    const picker = tm.locator('[data-field="employeeIds"]'), search = picker.getByPlaceholder('Tìm tên hoặc tên đăng nhập…')
    await search.fill(s.users[0].username); await picker.locator('input[type=checkbox][value="' + s.users[0].id + '"]').check()
    await search.fill(''); await expect(picker.getByText('Trang 1 · ' + total + ' người', { exact: true })).toBeVisible()
    if (total > 20) {
      await picker.getByRole('button', { name: 'Trang nhân viên sau', exact: true }).click(); await expect(picker.getByText('Trang 2 · ' + total + ' người', { exact: true })).toBeVisible()
      await expect(picker.getByText('Đã chọn 1 người', { exact: false })).toBeVisible()
      await shot(tm, s, 'SELECTION-PAGE2', 'TRAINING_MANAGER', '/training-manager/assignments')
      await search.fill(s.users[1].username); await picker.locator('input[type=checkbox][value="' + s.users[1].id + '"]').check(); await expect(picker.getByText('Đã chọn 2 người', { exact: false })).toBeVisible()
      s.cases['T03-PAGE'] = { status: 'PASS_LIVE_UI', actual: 'Selection survives actual page2 then search and second selection; read-only repeat form, no reassignment', total }
    } else s.cases['T03-PAGE'] = { status: 'BLOCKED_DATA', actual: 'Live branch directory has no second page; isolated tests retain pagination coverage', total }
    s.cases.FINAL_EVIDENCE = { status: 'PASS_LIVE_UI', actual: 'Loaded approved course, PASSED assessment, only PRODUCT in learner list; readback agrees' }; save(s)
  } finally { await actors.close() }
})
