import { test, expect } from '@playwright/test'
import fs from 'node:fs'
import process from 'node:process'
import { Actors, api, upload } from './harness.js'
import { captureEvidence } from '../helpers/evidence.js'
test('TRAINING generated lesson gate, authored URL persistence, invalid media and wrong role', async ({ browser }, info) => {
  test.skip(process.env.E2E_ALLOW_BUSINESS_WRITES !== 'true', 'Authorized local writes only')
  test.setTimeout(90_000)
  const file = 'e2e-private/training-20261118.json', s = JSON.parse(fs.readFileSync(file, 'utf8'))
  const save = () => fs.writeFileSync(file, JSON.stringify(s, null, 2))
  const actors = new Actors(browser, String(info.project.use.baseURL), 'e2e-private/training-20261118-operations.json')
  let stage = 'draft'
  try {
    const trainer = await actors.login('TRAINER'), tm = await actors.login('TRAINING_MANAGER')
    const old = JSON.parse(fs.readFileSync('e2e-private/final-flows-manifest.json', 'utf8'))
    if (!s.ids.mediaDraft) { const c = await api(trainer, 'Courses.Create', {}, { title: 'TRAINING_20261118 media negatives', courseType: 'EQUIPMENT', recipeVersionId: old.ids.version }); stage = 'draft create ' + c.status + ' ' + c.rule; expect(c.ok).toBe(true); s.ids.mediaDraft = Number(c.data.id); save() }
    const c = await api(trainer, 'Courses.Get', { id: s.ids.mediaDraft }); expect(c.data.title).toBe('TRAINING_20261118 media negatives'); expect(c.data.state).toBe('DRAFT')
    const modules = c.data.modules as { id: number; source: string; lessons: { id: number; title: string; content: string; mediaUrl: string | null }[] }[]
    const generated = modules.find(m => m.source === 'GENERATED')!.lessons[0]
    stage = 'generated gate'
    const denied = await api(trainer, 'Lessons.Update', { id: generated.id }, { title: 'Disallowed generated edit', content: 'Not allowed' }); expect(denied.status).toBe(409); expect(denied.rule).toBe('BR-30')
    const url = String(info.project.use.baseURL) + '/e2e/fixtures/technical-training.webm'
    if (!s.ids.mediaLesson) { const l = await api(trainer, 'CourseModules.AddLesson', { id: modules.find(m => m.source === 'AUTHORED')!.id }, { title: 'TRAINING_20261118 media negative lesson', content: 'Synthetic video exercise', mediaUrl: url }); expect(l.ok).toBe(true); s.ids.mediaLesson = Number(l.data.id); save() }
    stage = 'invalid URL and roles'
    const invalid = await api(trainer, 'Lessons.Update', { id: s.ids.mediaLesson }, { title: 'TRAINING_20261118 media negative lesson', content: 'Synthetic video exercise', mediaUrl: 'C:\\private\\video.webm' }); expect(invalid.status).toBe(400)
    const wrongRole = await api(tm, 'Lessons.Update', { id: s.ids.mediaLesson }, { title: 'Forbidden', mediaUrl: url }); expect(wrongRole.status).toBe(403)
    const badFile = await upload(trainer, 'Lessons.AddMedia', { id: s.ids.mediaLesson }, 'e2e/fixtures/technical-training.webm'); expect(badFile.status).toBe(400)
    const persisted = await api(trainer, 'Courses.Get', { id: s.ids.mediaDraft })
    const lessons = (persisted.data.modules as typeof modules).flatMap(m => m.lessons)
    expect(lessons.find(l => l.id === generated.id)?.title).toBe(generated.title)
    expect(lessons.find(l => l.id === s.ids.mediaLesson)?.mediaUrl).toBe(url)
    stage = 'actual author controls'
    await trainer.goto('/trainer/courses/' + s.ids.mediaDraft + '?section=content')
    const generatedCard = trainer.locator('.module-card').first(); await generatedCard.evaluate(el => { (el as HTMLDetailsElement).open = true }); await expect(generatedCard.getByRole('button', { name: 'Chỉnh sửa', exact: true })).toHaveCount(0)
    const lesson = trainer.locator('.lesson-card').filter({ hasText: 'TRAINING_20261118 media negative lesson' })
    await lesson.getByRole('button', { name: 'Chỉnh sửa', exact: true }).click()
    await expect(trainer.locator('#mediaUrl')).toHaveValue(url)
    await captureEvidence(trainer, { runId: 'TRAINING_20261118', caseId: 'VIDEO-URL-EDITOR', role: 'TRAINER', routeTemplate: '/trainer/courses/:id', scope: 'LIVE_UI', phase: 'retest', result: 'PASS', assertion: 'Draft authored field labels URL honestly; generated module has no edit control; API refusals retain persisted URL' })
    stage = 'unreachable URL UI and replacement'
    const missing = String(info.project.use.baseURL) + '/e2e/fixtures/no-such-training.webm'
    async function saveUrl(value: string) {
      await trainer.locator('#mediaUrl').fill(value)
      const response = trainer.waitForResponse(r => r.request().method() === 'PUT' && new URL(r.url()).pathname.endsWith('/lessons/' + s.ids.mediaLesson))
      await trainer.getByRole('dialog').locator('button[type=submit]').click(); expect((await response).status()).toBe(200)
      await trainer.getByRole('dialog').locator('footer').getByRole('button', { name: 'Đóng', exact: true }).click(); await trainer.reload()
    }
    await saveUrl(missing)
    await lesson.locator('video').evaluate(async node => { try { await (node as HTMLVideoElement).play() } catch { /* Expected actual local404, not fulfilled. */ } })
    await expect(lesson.getByRole('alert')).toContainText('Không phát được video')
    await captureEvidence(trainer, { runId: 'TRAINING_20261118', caseId: 'VIDEO-UNREACHABLE', role: 'TRAINER', routeTemplate: '/trainer/courses/:id', scope: 'LIVE_UI', phase: 'retest', result: 'PASS', assertion: 'Real local404 URL survives F5 and player explains failure without fake playback' })
    await lesson.getByRole('button', { name: 'Chỉnh sửa', exact: true }).click(); await saveUrl(url)
    await expect(lesson.locator('video')).toHaveAttribute('src', url)
    await lesson.locator('video').evaluate(async node => { const v = node as HTMLVideoElement; await v.play(); v.pause() })
    await expect(lesson.getByRole('alert')).toHaveCount(0)
    s.cases['MEDIA-UNREACHABLE-REPLACE'] = { status: 'PASS_LIVE_UI', assertion: 'Own draft URL saves actual local404; F5 playback shows error; replacing with validURL persists after F5, plays, and clears previous source/error' }
    s.cases['MEDIA-NEGATIVES'] = { status: 'PASS_LIVE_API', assertion: 'Generated edit409 BR-30; local Windows URL400; wrong-role403; lesson video file on image-only endpoint400; source title/URL retained' }; save()
  } catch { throw new Error('Sanitized media contract failure at ' + stage) }
  finally { await actors.close() }
})
