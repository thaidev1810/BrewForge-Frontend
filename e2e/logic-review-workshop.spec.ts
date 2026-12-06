import { test, expect } from '@playwright/test'
import fs from 'node:fs'
import process from 'node:process'
import { Actors, call, dir } from './inventory54.helpers.js'
import type { CourseDetailDto, InventoryView } from '../src/services/backend/contracts.js'

const enabled = process.env.E2E_LOGIC_REVIEW === 'true'
const api = (process.env.E2E_API_BASE_URL ?? '') + '/api/v1'
type Fixture = { courseId: number; sessionIds: number[]; enrollmentIds: number[] }
let fixture: Fixture

test.beforeAll(async ({ request }) => {
  if (!enabled) return
  test.setTimeout(300_000)
  const manifest = JSON.parse(fs.readFileSync(dir + '/demo-manifest.json', 'utf8'))
  expect(manifest.database).toMatch(/^brewforge_test_[a-f0-9]{32}$/)
  expect(manifest.api).toBe('http://localhost:5121')
  expect(api).toBe(manifest.api + '/api/v1')
  const info = await (await request.get(api + '/system/info')).json()
  expect(info).toMatchObject({ environment: 'Testing', ready: true, database: { appliedScripts: 29, missing: [], changed: [] } })
  const saved = dir + '/workshop-fixture.json'
  if (fs.existsSync(saved)) { fixture = JSON.parse(fs.readFileSync(saved, 'utf8')); return }
  // API-only preparation. Business actions under review below use real UI login and clicks.
  const tokens = new Map<string, string>()
  async function call<T = unknown>(user: string, path: string, method = 'GET', data?: unknown): Promise<T> {
    if (!tokens.has(user)) {
      const auth = await request.post(api + '/auth/login', { data: { username: user, password: 'Test-Only-Passw0rd' } })
      expect(auth.status()).toBe(200); tokens.set(user, (await auth.json()).accessToken)
    }
    const response = await request.fetch(api + path, { method, headers: { Authorization: 'Bearer ' + tokens.get(user) }, data })
    expect(response.ok(), method + ' ' + path + ': ' + await response.text()).toBe(true)
    return response.status() === 204 ? undefined as T : response.json()
  }
  const courseId = manifest.workshopCourseId as number
  const requirement = await call<{ id: number }>('trainer', `/workshops/courses/${courseId}/requirements`, 'POST', {
    name: 'LOGIC_REVIEW workshop', skill: 'Thực hiện đúng SOP', durationMinutes: 30,
    mandatory: true, passCriteria: 'Đủ kỹ năng', criticalSkills: ['Thao tác đúng'],
  })
  const course = await call<CourseDetailDto>('trainer', '/courses/' + courseId)
  for (const module of course.modules) {
    if (module.source !== 'GENERATED') {
      await call('trainer', '/course-modules/' + module.id, 'PUT', { durationMinutes: 5 })
      if (!module.lessons.length) await call('trainer', `/course-modules/${module.id}/lessons`, 'POST', { title: 'Chuẩn bị', content: 'Đọc SOP và chuẩn bị dụng cụ đúng yêu cầu.' })
      for (const lesson of module.lessons) await call('trainer', '/lessons/' + lesson.id, 'PUT', { content: 'Đọc SOP và thực hiện đúng trình tự.' })
    }
    await call('trainer', `/courses/${courseId}/quiz/questions`, 'POST', { courseModuleId: module.id, questionText: 'Chọn cách thực hiện đúng', options: [{ key: 'A', text: 'Theo SOP' }, { key: 'B', text: 'Bỏ bước' }], correctOption: 'A' })
  }
  await call('trainer', `/courses/${courseId}/submit`, 'POST')
  await call('rdmanager', `/courses/${courseId}/approve`, 'POST')
  const people: number[] = []
  for (let i = 0; i < 105; i++) {
    const user = await call<{ id: number }>('admin', '/users', 'POST', { username: 'logic' + String(i).padStart(3, '0'), email: `logic${i}@example.invalid`, password: 'Test-Only-Passw0rd', fullName: 'Logic learner ' + String(i).padStart(3, '0'), role: 'TRAINEE', branchId: manifest.drink.BranchId })
    people.push(user.id)
  }
  const assigned = await call<{ enrollmentIds: number[] }>('trainer', '/assignments', 'POST', { courseId, branchId: manifest.drink.BranchId, employeeIds: people, allTrainees: false, deadline: '2026-12-30', reason: 'Isolated pagination regression preparation' })
  const sessionIds: number[] = []
  for (let i = 0; i < 2; i++) {
    const session = await call<{ id: number }>('branchmgr', '/workshops', 'POST', { requirementId: requirement.id, branchId: manifest.drink.BranchId, startsAt: null, endsAt: null, timeZone: 'Asia/Ho_Chi_Minh', room: 'Logic ' + i, address: 'Test branch', capacity: 120, draft: true })
    sessionIds.push(session.id)
  }
  fixture = { courseId, sessionIds, enrollmentIds: assigned.enrollmentIds }
  fs.writeFileSync(saved, JSON.stringify(fixture, null, 2))
})

test('workshop selection stays within its session and recovers from a failed page request', async ({ browser }) => {
  test.skip(!enabled, 'Owned runtime only')
  const actors = new Actors(browser)
  try {
    const page = await actors.page('branchmgr')
    await page.goto('/store-manager/workshops?session=' + fixture.sessionIds[0])
    let roster = page.getByRole('form', { name: 'Chọn học viên workshop' })
    await roster.locator('input[type=checkbox]:enabled').first().check()
    await expect(roster.getByText('Đã chọn 1 học viên', { exact: true })).toBeVisible()
    await page.route('**/api/v1/assignments?**', async route => {
      if (new URL(route.request().url()).searchParams.get('page') === '2') await route.abort('connectionfailed')
      else await route.continue()
    })
    await roster.getByRole('button', { name: 'Trang sau' }).click()
    await expect(roster.getByRole('alert')).toBeVisible()
    await expect(roster.getByRole('button', { name: 'Thêm học viên đã chọn' })).toBeDisabled()
    await page.unroute('**/api/v1/assignments?**')
    await roster.getByRole('button', { name: 'Thử lại' }).click()
    await expect(roster.getByRole('checkbox')).toHaveCount(20)
    await expect(roster.getByText('Đã chọn 1 học viên', { exact: true })).toBeVisible()
    await page.getByRole('button', { name: 'Xem buổi ' + fixture.sessionIds[1], exact: true }).click()
    roster = page.getByRole('form', { name: 'Chọn học viên workshop' })
    await expect(roster.getByText('Đã chọn 0 học viên', { exact: true })).toBeVisible()
    await page.goBack()
    await expect(roster.getByText('Đã chọn 0 học viên', { exact: true })).toBeVisible()
    for (const width of [1440, 768, 390, 360]) {
      await page.setViewportSize({ width, height: 1000 })
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
    }
    fs.writeFileSync(dir + '/roster-recovery.json', JSON.stringify({ status: 'PASS_LIVE_UI', actualNetworkAbort: true, recoveredSelection: 1, switchedSessionSelection: 0, browserBackSelection: 0, widths: [1440, 768, 390, 360] }, null, 2))
  } finally { await actors.close() }
})

test('baseline: workshop roster must offer navigation beyond its first 100 learners', async ({ browser }) => {
  test.skip(!enabled || process.env.E2E_LOGIC_BASELINE !== 'true', 'Explicit pre-fix observation')
  const actors = new Actors(browser)
  try {
    const page = await actors.page('branchmgr')
    await page.goto('/store-manager/workshops?session=' + fixture.sessionIds[0])
    await expect(page.locator('fieldset').filter({ hasText: 'Chọn nhiều học viên' })).toBeVisible()
    const visible = await page.locator('fieldset').filter({ hasText: 'Chọn nhiều học viên' }).getByRole('checkbox').count()
    fs.writeFileSync(dir + '/roster-before.json', JSON.stringify({ prepared: fixture.enrollmentIds.length, visible, url: page.url() }, null, 2))
    await expect(page.getByRole('button', { name: 'Trang sau', exact: true })).toBeVisible()
  } finally { await actors.close() }
})

test('branch manager completes draft workshop schedules through UI', async ({ browser }) => {
  test.skip(!enabled || process.env.E2E_LOGIC_SCHEDULE !== 'true', 'Explicit schedule preparation')
  const actors = new Actors(browser)
  try {
    const page = await actors.page('branchmgr')
    for (let i = 0; i < fixture.sessionIds.length; i++) {
      await page.goto('/store-manager/workshops?session=' + fixture.sessionIds[i])
      await page.getByText('Đổi lịch / máy phù hợp hoặc hủy buổi', { exact: true }).click()
      const local = (value: number) => new Date(value + 7 * 3600000).toISOString().slice(0, 16)
      await page.getByLabel('Giờ bắt đầu mới').fill(local(Date.now() - (5 - i) * 3600000))
      await page.getByLabel('Giờ kết thúc mới').fill(local(Date.now() - (4.5 - i) * 3600000))
      const saved = page.waitForResponse(r => r.url() === `${api}/workshops/${fixture.sessionIds[i]}` && r.request().method() === 'PUT')
      await page.getByRole('button', { name: 'Lưu lịch mới, yêu cầu giảng viên nhận lại', exact: true }).click()
      expect((await saved).status()).toBe(200)
    }
  } finally { await actors.close() }
})

test('qualified trainer consumption draft cannot follow another session; replay and replace adjust stock once', async ({ browser, request }) => {
  test.skip(!enabled || process.env.E2E_LOGIC_USAGE !== 'true', 'Requires actual qualification and accepted workshops')
  test.setTimeout(120_000)
  const flow = JSON.parse(fs.readFileSync(dir + '/qualification-flow.json', 'utf8'))
  const manifest = JSON.parse(fs.readFileSync(dir + '/demo-manifest.json', 'utf8'))
  const actors = new Actors(browser)
  try {
    const page = await actors.page(flow.candidates[0].username)
    page.setDefaultTimeout(10_000)
    console.log('USAGE logged in')
    await page.goto('/trainer/workshops?session=' + fixture.sessionIds[0])
    await page.getByLabel('Nguyên liệu thực dùng', { exact: true }).selectOption(String(manifest.water))
    await page.getByLabel('Tổng lượng thực dùng theo đơn vị cơ sở').fill('123')
    await page.getByLabel('Lý do ghi / chỉnh tổng').fill('Draft belongs only to first session')
    console.log('USAGE first draft filled')
    await page.getByRole('button', { name: 'Xem buổi ' + fixture.sessionIds[1], exact: true }).click()
    await expect(page.getByLabel('Nguyên liệu thực dùng', { exact: true })).toHaveValue('')
    await expect(page.getByLabel('Tổng lượng thực dùng theo đơn vị cơ sở')).toHaveValue('')
    await expect(page.getByLabel('Lý do ghi / chỉnh tổng')).toHaveValue('')
    console.log('USAGE second session empty')
    await page.goBack()
    await expect(page.getByLabel('Tổng lượng thực dùng theo đơn vị cơ sở')).toHaveValue('')
    console.log('USAGE Back empty')
    const reference = `workshop:${fixture.sessionIds[0]};ingredient:${manifest.water}`
    const read = async () => await call(request, 'branchmgr', '/branch-inventory') as InventoryView
    const net = (view: InventoryView) => view.entries.filter(e => e.reference === reference).reduce((n, e) => n + e.quantity, 0)
    const before = await read(), initial = net(before)
    for (const total of [-initial + 1, -initial + 1, -initial + 2]) {
      await page.getByLabel('Nguyên liệu thực dùng', { exact: true }).selectOption(String(manifest.water))
      await page.getByLabel('Tổng lượng thực dùng theo đơn vị cơ sở').fill(String(total))
      await page.getByLabel('Lý do ghi / chỉnh tổng').fill('Actual UI total, replay and delta check')
      const saved = page.waitForResponse(r => r.url() === `${api}/workshops/${fixture.sessionIds[0]}/usage` && r.request().method() === 'PUT')
      await page.getByRole('button', { name: 'Lưu tổng thực dùng', exact: true }).click()
      expect((await saved).status()).toBe(204)
      console.log('USAGE saved total ' + total)
      await expect(page.getByLabel('Tổng lượng thực dùng theo đơn vị cơ sở')).toHaveValue('')
      expect(net(await read())).toBe(-total)
    }
    await page.reload()
    expect(net(await read())).toBe(initial - 2)
    fs.writeFileSync(dir + '/usage-result.json', JSON.stringify({ status: 'PASS_LIVE_UI', qualifiedTrainer: flow.candidates[0].userId, sessionIds: fixture.sessionIds, ingredientId: manifest.water, initialNet: initial, finalNet: initial - 2, draftIsolation: ['switch session', 'Back', 'successful save clears'], replay: 'same total leaves stock unchanged', replace: 'only difference consumed', refresh: true }, null, 2))
  } finally { await actors.close() }
})

test('learner can retry failed workshop verification from practical schedule panel', async ({ browser }) => {
  test.skip(!enabled, 'Owned runtime only')
  const main = JSON.parse(fs.readFileSync(dir + '/main-flow.json', 'utf8'))
  const actors = new Actors(browser)
  try {
    const page = await actors.page(main.learners[0].username)
    const gate = `**/workshops/enrollments/${main.learners[0].enrollmentId}/gate`
    await page.route(gate, route => route.abort('connectionfailed'))
    await page.goto('/barista/learning/' + main.learners[0].enrollmentId + '/results')
    const panel = page.locator('section').filter({ has: page.getByRole('heading', { name: 'Lịch thực hành', exact: true }) })
    await expect(panel.getByText('Chưa xác minh được điều kiện workshop. Thử lại bên dưới trước khi đặt lịch.', { exact: true })).toBeVisible()
    await expect(panel.getByRole('alert')).toBeVisible()
    await page.unroute(gate)
    await panel.getByRole('button', { name: 'Thử lại', exact: true }).click()
    await expect(panel.getByRole('alert')).toHaveCount(0)
    await expect(panel.getByText('Đang kiểm tra workshop.', { exact: true })).toHaveCount(0)
    fs.writeFileSync(dir + '/practical-retry.json', JSON.stringify({ status: 'PASS_LIVE_UI', actualNetworkAbort: true, explicitRetry: true }, null, 2))
  } finally { await actors.close() }
})

test('draft and cancelled workshops do not offer actions that the backend rejects', async ({ browser }) => {
  test.skip(!enabled, 'Owned runtime only')
  const main = JSON.parse(fs.readFileSync(dir + '/main-flow.json', 'utf8'))
  const actors = new Actors(browser)
  try {
    const bm = await actors.page('branchmgr'), tm = await actors.page('trainingmgr')
    await bm.goto('/store-manager/workshops')
    await bm.getByLabel('Khóa PRODUCT', { exact: true }).selectOption(String(main.courseId))
    await bm.getByLabel('Nội dung workshop', { exact: true }).selectOption(String(main.requirements[0]))
    await bm.getByLabel('Lưu nháp, chưa gửi phân công', { exact: true }).check()
    const created = bm.waitForResponse(r => r.url() === api + '/workshops' && r.request().method() === 'POST')
    await bm.getByRole('button', { name: 'Lưu lịch workshop', exact: true }).click()
    const response = await created
    expect(response.status()).toBe(200)
    const session = await response.json()
    await tm.goto('/training-manager/workshops?session=' + session.id)
    await expect(tm.getByRole('heading', { name: 'LOGIC_REVIEW workshop', exact: true }).last()).toBeVisible()
    await expect(tm.getByRole('button', { name: 'Phân công / đổi giảng viên', exact: true })).toHaveCount(0)
    await bm.goto('/store-manager/workshops?session=' + session.id)
    await bm.getByText('Đổi lịch / máy phù hợp hoặc hủy buổi', { exact: true }).click()
    await bm.getByLabel('Lý do hủy do cửa hàng / máy hỏng', { exact: true }).fill('Hủy nháp test, giữ lịch sử')
    const cancelled = bm.waitForResponse(r => r.url() === `${api}/workshops/${session.id}/cancel` && r.request().method() === 'POST')
    await bm.getByRole('button', { name: 'Hủy buổi, giữ lịch sử và danh sách', exact: true }).click()
    expect((await cancelled).status()).toBe(204)
    await bm.reload()
    await expect(bm.getByRole('form', { name: 'Chọn học viên workshop' })).toHaveCount(0)
    await expect(bm.getByText('Đổi lịch / máy phù hợp hoặc hủy buổi', { exact: true })).toHaveCount(0)
    await tm.reload()
    await expect(tm.getByRole('button', { name: 'Phân công / đổi giảng viên', exact: true })).toHaveCount(0)
    await expect(tm.getByText('Đổi lịch / máy phù hợp hoặc hủy buổi', { exact: true })).toHaveCount(0)
    fs.writeFileSync(dir + '/cancelled-result.json', JSON.stringify({ status: 'PASS_LIVE_UI', sessionId: session.id, roles: ['BRANCH_MANAGER', 'TRAINING_MANAGER'], draftAssignmentHidden: true, cancelledRosterAssignmentRescheduleHidden: true, F5: true }, null, 2))
  } finally { await actors.close() }
})

test('workshop roster reaches learners beyond first 100 and preserves selection across pages', async ({ browser, request }) => {
  test.skip(!enabled, 'Requires explicitly owned logic review runtime')
  const actors = new Actors(browser)
  try {
    const page = await actors.page('branchmgr')
    await page.goto('/store-manager/workshops?session=' + fixture.sessionIds[0])
    const roster = page.getByRole('form', { name: 'Chọn học viên workshop' })
    await expect(roster).toBeVisible()
    const first = roster.locator('input[type=checkbox]:enabled').first()
    await expect(first).toBeVisible()
    const previousCount = await page.getByTestId(/^workshop-participant-/).count()
    await first.check()
    await roster.getByRole('button', { name: 'Trang sau' }).click()
    await roster.locator('input[type=checkbox]:enabled').first().check()
    await expect(roster.getByText('Đã chọn 2 học viên', { exact: true })).toBeVisible()
    for (let i = 0; i < 4; i++) await roster.getByRole('button', { name: 'Trang sau' }).click()
    await expect(roster.getByRole('checkbox')).toHaveCount(5)
    await roster.locator('input[type=checkbox]:enabled').last().check()
    const saved = page.waitForResponse(r => r.url() === `${api}/workshops/${fixture.sessionIds[0]}/participants` && r.request().method() === 'POST')
    await roster.getByRole('button', { name: 'Thêm học viên đã chọn' }).click()
    expect((await saved).status()).toBe(204)
    await page.reload()
    await expect(page.getByTestId(/^workshop-participant-/)).toHaveCount(previousCount + 3)
    const fresh = await actors.page('branchmgr')
    await fresh.goto('/store-manager/workshops?session=' + fixture.sessionIds[0])
    await expect(fresh.getByTestId(/^workshop-participant-/)).toHaveCount(previousCount + 3)
    const auth = await request.post(api + '/auth/login', { data: { username: 'branchmgr', password: 'Test-Only-Passw0rd' } })
    const workshops = await (await request.get(api + '/workshops', { headers: { Authorization: 'Bearer ' + (await auth.json()).accessToken } })).json()
    expect((workshops as { session: { id: number }; participants: unknown[] }[]).find(w => w.session.id === fixture.sessionIds[0])!.participants).toHaveLength(previousCount + 3)
    fs.writeFileSync(dir + '/roster-result.json', JSON.stringify({ status: 'PASS_LIVE_UI', fixture, selected: 3, apiPreparation: 'Course/requirements/105 learners/assignments/two draft sessions; no attendance/certificates seeded', ui: ['real branch-manager login', 'six pages', 'three selections', 'save', 'F5', 'fresh login', 'API readback'] }, null, 2))
  } finally { await actors.close() }
})
