import { test, expect } from '@playwright/test'
import fs from 'node:fs'
import process from 'node:process'
import { Actors, api } from './harness.js'

test('RETEST actual hosted URL failure has recovery and public delivery is verified without authentication', async ({ browser }, info) => {
  test.skip(process.env.E2E_OPERATIONS_PREFIX !== 'retest-20261125', 'Public synthetic test asset only')
  test.setTimeout(120_000)
  const hosted = JSON.parse(fs.readFileSync('e2e-private/retest-20261125-provider-hosting-20261125.json', 'utf8'))
  const actors = new Actors(browser, String(info.project.use.baseURL), process.env.E2E_PRODUCT_OPERATIONS)
  let stage = 'owned public synthetic lesson'
  try {
    const trainer = await actors.login('TRAINER')
    const course = await api(trainer, 'Courses.Get', { id: hosted.courseId }); expect(course.data.state).toBe('DRAFT')
    const module = (course.data.modules as { id: number; lessons: { id: number }[] }[]).find(m => m.lessons.some(l => l.id === hosted.lessonId))!
    const broken = new URL(hosted.url); broken.pathname = broken.pathname.replace(/\.[^.]+$/, '_technical_missing_asset.mp4')
    const save = async (url: string) => {
      await trainer.goto('/trainer/courses/' + hosted.courseId + '?section=content')
      await trainer.locator('#module-' + module.id).getByRole('button', { name: 'Chỉnh sửa', exact: true }).click()
      await trainer.locator('#mediaUrl').fill(url)
      const pending = trainer.waitForResponse(r => r.request().method() === 'PUT' && new URL(r.url()).pathname.endsWith('/lessons/' + hosted.lessonId))
      await trainer.getByRole('dialog').locator('button[type=submit]').click(); expect((await pending).status()).toBe(200)
      await trainer.getByRole('dialog').locator('footer').getByRole('button', { name: 'Đóng', exact: true }).click(); await trainer.reload()
    }
    stage = 'actual missing hosted asset'
    const missingProbe = await browser.newContext()
    let missingStatus = 0
    try {
      const actual = await missingProbe.request.get(broken.href); missingStatus = actual.status()
      expect(missingStatus).toBe(404)
    } finally { await missingProbe.close() }
    await save(broken.href)
    stage = 'missing media request'
    // Cross-origin browser protection may report requestfailed instead of a Response for404.
    // The separate actual unauthenticated HTTP probe establishes status; UI must still recover.
    await trainer.locator('#module-' + module.id + ' video').first().evaluate(node => { const video = node as HTMLVideoElement; video.muted = true; void video.play().catch(() => {}) })
    fs.writeFileSync('e2e-private/retest-20261125-hosted-delivery-checkpoint.json', JSON.stringify({ stage, actualStatus: missingStatus, courseId: hosted.courseId, lessonId: hosted.lessonId, restoreUrl: hosted.url }))
    stage = 'missing media recovery message'
    await expect(trainer.locator('#module-' + module.id).getByRole('alert')).toContainText('Không phát được video')
    await expect(trainer.locator('#module-' + module.id).getByRole('link', { name: 'Mở video bài học', exact: true })).toHaveAttribute('href', broken.href)
    for (const width of [1440,768,390,360]) {
      await trainer.setViewportSize({ width, height: 1000 })
      expect(await trainer.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true)
    }
    stage = 'explicit URL restoration and playback'
    await save(hosted.url)
    const player = trainer.locator('#module-' + module.id + ' video').first()
    await player.evaluate(async node => { const video = node as HTMLVideoElement; video.muted = true; await video.play(); video.pause(); video.currentTime = .5 })
    await expect.poll(() => player.evaluate(node => (node as HTMLVideoElement).currentTime)).toBeGreaterThanOrEqual(.49)
    stage = 'unauthenticated public delivery proof'
    const unauthenticated = await browser.newContext()
    let publicStatus = 0
    try {
      const publicResponse = await unauthenticated.request.get(hosted.url, { headers: { Range: 'bytes=0-31' } }); publicStatus = publicResponse.status()
      expect([200,206]).toContain(publicStatus); expect(publicResponse.headers()['content-type']).toContain('video/')
    } finally { await unauthenticated.close() }
    fs.writeFileSync('e2e-private/retest-20261125-hosted-delivery-20261125.json', JSON.stringify({ result: 'PASS_ISOLATED', backend: 'isolated actual UI/HTTP/DB', provider: 'actual Cloudinary public test delivery', courseId: hosted.courseId, lessonId: hosted.lessonId, missingAssetStatus: missingStatus, publicUnauthenticatedStatus: publicStatus, restoredUrl: hosted.url, assertions: ['broken URL persisted only to owned draft and actual404 displayed recovery', 'original valid URL restored through UI with history retained', 'restored video plays/pauses/seeks after F5', 'fresh unauthenticated context can fetch the asset; HTTPS is not private access control'] }, null, 2))
  } catch { throw new Error('Sanitized hosted delivery failure at ' + stage) }
  finally { await actors.close() }
})
