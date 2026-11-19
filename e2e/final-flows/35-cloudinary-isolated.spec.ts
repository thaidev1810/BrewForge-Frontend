import { test, expect } from '@playwright/test'
import fs from 'node:fs'
import { Actors, api } from './harness.js'
import { captureEvidence } from '../helpers/evidence.js'

test('ISOLATED Cloudinary validation, errors, cancel and failed lesson save preserve draft', async ({ browser }, info) => {
  test.setTimeout(90_000)
  const actors=new Actors(browser,String(info.project.use.baseURL),'e2e-private/cloudinary-isolated-operations.json')
  let stage='draft'
  try {
    const page=await actors.login('TRAINER')
    const s=JSON.parse(fs.readFileSync('e2e-private/training-20261118.json','utf8'))
    const before=await api(page,'Courses.Get',{id:s.ids.mediaDraft})
    expect(before.data.state).toBe('DRAFT')
    await page.goto('/trainer/courses/'+s.ids.mediaDraft+'?section=content')
    await page.locator('.lesson-card').filter({hasText:'TRAINING_20261118 media negative lesson'}).getByRole('button',{name:'Chỉnh sửa',exact:true}).click()
    const old=await page.locator('#mediaUrl').inputValue()
    for (const width of [1440,390]) { await page.setViewportSize({width,height:900}); await captureEvidence(page,{runId:'CLD_20261118',caseId:'FINAL-EDITOR',role:'TRAINER',routeTemplate:'/trainer/courses/:id',scope:'LIVE_UI',phase:'retest',result:'PASS',assertion:'Final controls on actual owned draft14; no upload performed at this capture',masks:['#mediaUrl']}) }
    let mode='error', calls=0
    const fixture=fs.readFileSync('e2e/fixtures/technical-training.webm')
    let release: (()=>void)|undefined
    await page.route('https://api.cloudinary.com/**',async route=>{
      calls++
      if(mode==='network') return route.abort('failed')
      if(mode==='hold'){await new Promise<void>(resolve=>{release=resolve});await route.abort().catch(()=>{});return}
      if(mode==='error') return route.fulfill({status:400,contentType:'application/json',body:JSON.stringify({error:{message:'TEST_ONLY refused'}})})
      return route.fulfill({status:200,contentType:'application/json',body:JSON.stringify({resource_type:mode==='image'?'image':'video',secure_url:mode==='host'?'https://example.invalid/video.webm':'https://res.cloudinary.com/k4gjerpw/video/upload/v1/TEST_ONLY.webm'})})
    })
    stage='local validation'
    for(const file of [{name:'bad.txt',mimeType:'text/plain',buffer:Buffer.from('TEST_ONLY')},{name:'too-large.webm',mimeType:'video/webm',buffer:Buffer.alloc(21*1024*1024)}]){
      await page.locator('#lesson-video-file').setInputFiles(file)
      await page.getByRole('button',{name:'Tải video lên',exact:true}).click()
      await expect(page.getByText('Chọn MP4, MOV hoặc WEBM không rỗng, tối đa 20 MB.',{exact:true})).toBeVisible();expect(calls).toBe(0)
    }
    stage='rejected responses'
    for(mode of ['network','error','image','host']){
      await page.locator('#lesson-video-file').setInputFiles({name:'synthetic.webm',mimeType:'video/webm',buffer:fixture})
      await page.getByRole('button',{name:'Tải video lên',exact:true}).click()
        await expect(page.getByText(mode==='network'?'Không tải được video. Kiểm tra kết nối rồi thử lại có chủ ý.':'Chưa nhận được video hợp lệ.',{exact:false})).toBeVisible();await expect(page.locator('#mediaUrl')).toHaveValue(old)
    }
    stage='cancel'
    mode='hold';await page.getByRole('button',{name:'Tải video lên',exact:true}).click()
    await expect(page.getByRole('button',{name:'Hủy tải video',exact:true})).toBeVisible()
    await expect(page.getByRole('dialog').locator('button[type=submit]')).toBeDisabled()
    await expect.poll(()=>!!release).toBe(true)
    await page.getByRole('button',{name:'Hủy tải video',exact:true}).click();release?.()
    await expect(page.getByText('Đã hủy gửi.',{exact:false})).toBeVisible();await expect(page.locator('#mediaUrl')).toHaveValue(old)
    stage='upload success then failed lesson save'
    mode='valid';const beforeDouble=calls;await page.getByRole('button',{name:'Tải video lên',exact:true}).evaluate(button=>{const control=button as HTMLButtonElement;control.click();control.click()})
    await expect(page.getByText('Video đã tải lên, bài học chưa được lưu.',{exact:false})).toBeVisible()
    expect(calls).toBe(beforeDouble+1)
    await page.route('**/api/v1/lessons/'+s.ids.mediaLesson,route=>route.request().method()==='PUT'?route.fulfill({status:409,contentType:'application/json',body:JSON.stringify({code:'RULE_VIOLATION',rule:'TEST_ONLY',message:'TEST_ONLY save refused'})}):route.continue())
    const count=calls
    await page.getByRole('dialog').locator('button[type=submit]').click()
    await expect(page.getByRole('dialog').locator('.error-box')).toBeVisible()
    await expect(page.locator('#mediaUrl')).toHaveValue('https://res.cloudinary.com/k4gjerpw/video/upload/v1/TEST_ONLY.webm');expect(calls).toBe(count)
    const persisted=await api(page,'Courses.Get',{id:s.ids.mediaDraft});const lesson=(persisted.data.modules as {lessons:{id:number;mediaUrl:string}[]}[]).flatMap(m=>m.lessons).find(l=>l.id===s.ids.mediaLesson);expect(lesson?.mediaUrl).toBe(old)
  } catch { throw new Error('Sanitized ISOLATED Cloudinary assertion at '+stage) }
  finally { await actors.close() }
})
