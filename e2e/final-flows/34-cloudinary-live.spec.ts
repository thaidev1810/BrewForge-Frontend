import { test, expect } from '@playwright/test'
import fs from 'node:fs'
import process from 'node:process'
import { Actors, api, identity } from './harness.js'
import { captureEvidence } from '../helpers/evidence.js'

test('CLOUDINARY synthetic upload, explicit lesson save and real learner playback', async ({ browser }, info) => {
  test.skip(process.env.E2E_ALLOW_BUSINESS_WRITES !== 'true', 'Authorized local synthetic test only')
  test.setTimeout(180_000)
  const file = 'e2e-private/cloudinary-20261118.json'
  const s = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file,'utf8')) : {}
  const save = () => fs.writeFileSync(file, JSON.stringify(s,null,2))
  const actors = new Actors(browser, String(info.project.use.baseURL), 'e2e-private/cloudinary-20261118-operations.json')
  let stage = 'login'
  try {
    const trainer = await actors.login('TRAINER')
    if (!s.course) { const c = await api(trainer,'Courses.Create',{}, { title: 'CLD_20261118 synthetic video', courseType: 'INDUCTION' }); expect(c.ok).toBe(true); s.course = Number(c.data.id); save() }
    let course = await api(trainer,'Courses.Get',{id:s.course}); expect(course.data.title).toBe('CLD_20261118 synthetic video')
    if (!s.lesson) { const module = (course.data.modules as {id:number}[])[0]; const l = await api(trainer,'CourseModules.AddLesson',{id:module.id},{ title:'CLD_20261118 synthetic lesson',content:'Synthetic video test. No real person or competency evidence.' }); expect(l.ok).toBe(true); s.lesson=Number(l.data.id); save() }
    if (process.env.CLOUDINARY_PHASE === 'before') {
      await trainer.goto('/trainer/courses/'+s.course+'?section=content')
      await trainer.locator('.lesson-card').filter({hasText:'CLD_20261118 synthetic lesson'}).getByRole('button',{name:'Chỉnh sửa',exact:true}).click()
      for (const width of [1440,390]) { await trainer.setViewportSize({width,height:900}); await captureEvidence(trainer,{runId:'CLD_20261118',caseId:'UPLOAD-EDITOR',role:'TRAINER',routeTemplate:'/trainer/courses/:id',scope:'LIVE_UI',phase:'before',result:'REPRODUCED',assertion:'Same owned draft lesson before direct upload control'}) }
      return
    }
    stage='upload and save'
    if (course.data.state === 'DRAFT') {
      await trainer.goto('/trainer/courses/'+s.course+'?section=content')
      await trainer.locator('.lesson-card').filter({hasText:'CLD_20261118 synthetic lesson'}).getByRole('button',{name:'Chỉnh sửa',exact:true}).click()
      if (!s.url) {
        await trainer.locator('#lesson-video-file').setInputFiles('e2e/fixtures/technical-training.webm')
        let cleanHeaders = false
        trainer.on('request', request => { if (request.url().startsWith('https://api.cloudinary.com/')) cleanHeaders = !('authorization' in request.headers()) })
        const uploaded=trainer.waitForResponse(r=>r.request().method()==='POST' && r.url().endsWith('/video/upload'),{timeout:60_000})
        await trainer.getByRole('button',{name:'Tải video lên',exact:true}).click()
        const response=await uploaded; expect(response.ok()).toBe(true); expect(cleanHeaders).toBe(true)
        await expect(trainer.getByText('Video đã tải lên, bài học chưa được lưu.',{exact:false})).toBeVisible()
        s.url=await trainer.locator('#mediaUrl').inputValue(); const u=new URL(s.url); expect(u.hostname).toBe('res.cloudinary.com'); expect(u.protocol).toBe('https:'); save()
        const notSaved=await api(trainer,'Courses.Get',{id:s.course}); const lesson=(notSaved.data.modules as {lessons:{id:number;mediaUrl:string|null}[]}[]).flatMap(m=>m.lessons).find(l=>l.id===s.lesson); expect(lesson?.mediaUrl).toBeNull()
      } else await trainer.locator('#mediaUrl').fill(s.url)
      for(const width of [1440,390]) { await trainer.setViewportSize({width,height:900}); await captureEvidence(trainer,{runId:'CLD_20261118',caseId:'UPLOAD-EDITOR',role:'TRAINER',routeTemplate:'/trainer/courses/:id',scope:'LIVE_UI',phase:'after',result:'PASS',assertion:'Upload finished, lesson not yet saved; public synthetic video only',masks:['#mediaUrl']}) }
      const saved=trainer.waitForResponse(r=>r.request().method()==='PUT' && new URL(r.url()).pathname.endsWith('/lessons/'+s.lesson))
      await trainer.getByRole('dialog').locator('button[type=submit]').click(); expect((await saved).status()).toBe(200)
      await trainer.getByRole('dialog').locator('footer').getByRole('button',{name:'Đóng',exact:true}).click(); await trainer.reload()
      course=await api(trainer,'Courses.Get',{id:s.course}); const lessons=(course.data.modules as {lessons:{id:number;mediaUrl:string}[]}[]).flatMap(m=>m.lessons); expect(lessons.find(l=>l.id===s.lesson)?.mediaUrl).toBe(s.url)
      const questions=await api(trainer,'Courses.ListQuestions',{id:s.course})
      for(const module of course.data.modules as {id:number;lessons:unknown[]}[]) {
        expect((await api(trainer,'CourseModules.Update',{id:module.id},{durationMinutes:1})).ok).toBe(true)
        if(!module.lessons.length) expect((await api(trainer,'CourseModules.AddLesson',{id:module.id},{title:'CLD_20261118 technical lesson',content:'Synthetic technical exercise.'})).ok).toBe(true)
        if(!(questions.data as unknown as {courseModuleId:number}[]).some(q=>q.courseModuleId===module.id)) expect((await api(trainer,'Courses.AddQuestion',{id:s.course},{courseModuleId:module.id,questionText:'Synthetic exercise?',options:[{key:'A',text:'Yes'},{key:'B',text:'No'}],correctOption:'A'})).ok).toBe(true)
      }
      expect((await api(trainer,'Courses.Submit',{id:s.course})).ok).toBe(true)
    }
    stage='publish and assign'
    const rd=await actors.login('RD_MANAGER'); if((await api(trainer,'Courses.Get',{id:s.course})).data.state==='PENDING_APPROVAL') expect((await api(rd,'Courses.Approve',{id:s.course})).ok).toBe(true)
    const learner=await actors.login('TRAINEE'), tm=await actors.login('TRAINING_MANAGER'), who=await identity(learner)
    expect((await api(tm,'Assignments.Assign',{}, {courseId:s.course,branchId:who.branchId,employeeIds:[who.id],allTrainees:false})).ok).toBe(true)
    const mine=await api(learner,'Enrollments.Mine'); const enrollment=(mine.data as unknown as {id:number;courseId:number}[]).find(e=>e.courseId===s.course)!; s.enrollment=enrollment.id; save()
    stage='learner playback'
    await learner.goto('/barista/learning/'+s.enrollment)
    const video=learner.locator('video').first(); await expect(video).toBeVisible(); await expect(video).toHaveAttribute('src',s.url)
    await video.evaluate(async node=>{const v=node as HTMLVideoElement;await v.play();v.pause();v.currentTime=1})
    await expect.poll(()=>video.evaluate(node=>(node as HTMLVideoElement).currentTime)).toBeGreaterThanOrEqual(.9)
    const modules=await api(learner,'Enrollments.Modules',{id:s.enrollment}); expect((modules.data as unknown as {readLessonIds:number[]}[]).flatMap(m=>m.readLessonIds)).toHaveLength(0)
    await learner.reload(); await expect(learner.locator('video').first()).toHaveAttribute('src',s.url)
    for(const width of [1440,390]) { await learner.setViewportSize({width,height:900}); await learner.locator('video').first().scrollIntoViewIfNeeded(); await captureEvidence(learner,{runId:'CLD_20261118',caseId:'LEARNER-PLAYBACK',role:'TRAINEE',routeTemplate:'/barista/learning/:id',scope:'LIVE_UI',phase:'retest',result:'PASS',assertion:'Actual Cloudinary URL persisted after F5; learner play/pause/seek; no lesson auto-completion'}) }
    s.status='PASS_LIVE_UI'; save()
  } catch { throw new Error('Sanitized Cloudinary live failure at '+stage) }
  finally { await actors.close() }
})
