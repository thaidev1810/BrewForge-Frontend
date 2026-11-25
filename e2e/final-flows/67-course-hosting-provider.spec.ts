import { test, expect } from '@playwright/test'
import fs from 'node:fs'
import process from 'node:process'
import { Actors, api } from './harness.js'

test('RETEST actual public test video provider rejects invalid recording, explicit retry saves and plays after new login', async ({ browser }, info) => {
  test.skip(process.env.E2E_OPERATIONS_PREFIX !== 'retest-20261125', 'Existing explicitly enabled public test preset; synthetic media only')
  test.setTimeout(150_000)
  const actors = new Actors(browser, String(info.project.use.baseURL), process.env.E2E_PRODUCT_OPERATIONS)
  let stage = 'owned draft lesson'
  try {
    const page = await actors.login('TRAINER'), run = 'RETEST_HOST_' + Date.now().toString(36)
    const made = await api(page, 'Courses.Create', {}, { title: run, courseType: 'INDUCTION' }); expect(made.ok).toBe(true)
    const courseId = Number(made.data.id)
    const course = await api(page, 'Courses.Get', { id: courseId })
    const module = (course.data.modules as { id: number; moduleType: string }[]).find(m => m.moduleType === 'COMMON_MISTAKES')!
    const lesson = await api(page, 'CourseModules.AddLesson', { id: module.id }, { title: run + ' lesson', content: 'Synthetic public video test only, no people or competency evidence.' }); expect(lesson.ok).toBe(true)
    const lessonId = Number(lesson.data.id)
    await page.goto('/trainer/courses/' + courseId + '?section=content')
    await page.locator('#module-' + module.id).getByRole('button', { name: 'Chỉnh sửa', exact: true }).click()
    let uploads = 0, leakedAuth = false
    page.on('request', request => { if (request.url().startsWith('https://api.cloudinary.com/')) { uploads++; leakedAuth ||= 'authorization' in request.headers() || 'cookie' in request.headers() } })
    stage = 'actual provider rejection'
    await page.locator('#lesson-video-file').setInputFiles({ name: 'invalid-synthetic.mp4', mimeType: 'video/mp4', buffer: Buffer.from('Synthetic negative: this is not a video') })
    let pending = page.waitForResponse(r => r.request().method() === 'POST' && r.url().startsWith('https://api.cloudinary.com/') && r.url().endsWith('/video/upload'), { timeout: 60_000 })
    await page.getByRole('button', { name: 'Tải video lên', exact: true }).click()
    const invalid = await pending; expect(invalid.status()).toBe(400)
    await expect(page.getByRole('alert').filter({ hasText: 'Chưa nhận được video hợp lệ' })).toBeVisible()
    expect(uploads).toBe(1); await expect(page.locator('#mediaUrl')).toHaveValue('')
    stage = 'explicit real provider retry'
    await page.locator('#lesson-video-file').setInputFiles('../backend/tests/BrewForge.Api.Tests/Fixtures/synthetic-practical.mp4')
    pending = page.waitForResponse(r => r.request().method() === 'POST' && r.url().startsWith('https://api.cloudinary.com/') && r.url().endsWith('/video/upload'), { timeout: 60_000 })
    await page.getByRole('button', { name: 'Tải video lên', exact: true }).click(); expect((await pending).ok()).toBe(true)
    expect(uploads).toBe(2); expect(leakedAuth).toBe(false)
    await expect(page.getByText('Video đã tải lên, bài học chưa được lưu.', { exact: false })).toBeVisible()
    const url = await page.locator('#mediaUrl').inputValue(); expect(new URL(url).hostname).toBe('res.cloudinary.com')
    const saved = page.waitForResponse(r => r.request().method() === 'PUT' && new URL(r.url()).pathname.endsWith('/lessons/' + lessonId))
    await page.getByRole('dialog').locator('button[type=submit]').click(); expect((await saved).status()).toBe(200)
    await page.getByRole('dialog').locator('footer').getByRole('button', { name: 'Đóng', exact: true }).click()
    stage = 'new login playback'
    const fresh = await actors.login('TRAINER'); await fresh.goto('/trainer/courses/' + courseId + '?section=content'); await fresh.reload()
    const player = fresh.locator('#module-' + module.id + ' video').first()
    await expect(player).toHaveAttribute('src', url)
    await player.evaluate(async node => { const video = node as HTMLVideoElement; video.muted = true; await video.play(); video.pause(); video.currentTime = .5 })
    await expect.poll(() => player.evaluate(node => (node as HTMLVideoElement).currentTime)).toBeGreaterThanOrEqual(.49)
    fs.writeFileSync('e2e-private/retest-20261125-provider-hosting-20261125.json', JSON.stringify({ result: 'PASS_ISOLATED', backend: 'isolated HTTP/DB', provider: 'actual Cloudinary public test integration; no mock response', courseId, lessonId, url, file: 'synthetic-practical.mp4', bytes: 4227, invalidStatus: invalid.status(), uploads, authorizationLeaked: leakedAuth, assertions: ['actual provider400, no automatic retry', 'explicit valid retry uploaded actual synthetic MP4', 'explicit lesson PUT and new login/F5 retained URL', 'actual provider delivery play/pause/seek succeeded'], remaining: ['public test hosting is not private storage', 'provider timeout not induced; transport outage tests are isolated adapters', 'no Admin API/delete/account changes'] }, null, 2))
  } catch { throw new Error('Sanitized hosting/provider failure at ' + stage) }
  finally { await actors.close() }
})
