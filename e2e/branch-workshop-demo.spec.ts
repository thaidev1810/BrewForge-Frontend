import { test, expect, type Page, type BrowserContext } from '@playwright/test'
import fs from 'node:fs'
import process from 'node:process'
import { zipSync, strToU8 } from 'fflate'
import type { InventoryView as Inventory, RecipeVersionDto } from '../src/services/backend/contracts.js'
const enabled=process.env.E2E_BRANCH_WORKSHOP==='true'
const manifestPath='D:/capstone/BrewForge-task-artifacts/demo-manifest.json'
const m=enabled?JSON.parse(fs.readFileSync(manifestPath,'utf8')):null
const api='http://localhost:5115/api/v1'
test.use({actionTimeout:15000})
test.beforeEach(async({page})=>{page.on('pageerror',e=>console.log('PAGE_ERROR',e.message))})
test('Final retained demo readback on current runtime and four screen widths',async({page,browser,request})=>{
 test.skip(!enabled,'Owned isolated host required');test.setTimeout(90000)
 const health=await(await request.get(api+'/system/info')).json();expect(health.ready).toBe(true);expect(health.environment).toBe('Testing');expect(health.database.appliedScripts).toBe(25)
 const auth=await request.post(api+'/auth/login',{data:{username:'branchmgr',password:'Test-Only-Passw0rd'}}),headers={Authorization:'Bearer '+(await auth.json()).accessToken}
 const read=async()=>await(await request.get(api+'/branch-inventory',{headers})).json() as Inventory
 const first=await read(),dish=first.serving.find(s=>s.recipeId===m.drink.RecipeId)!
 expect(dish.canServe).toBe(true);expect(Date.parse(dish.observedSince)).toBeLessThanOrEqual(Date.parse(dish.evaluatedAt))
 expect(first.lots.filter(x=>x.lot.ingredientId===m.drink.IngredientId&&x.lot.location==='COUNTER').reduce((n,x)=>n+x.lot.quantity,0)).toBe(870)
 const sales=await(await request.get(api+'/sales?size=100',{headers})).json(),matching=sales.items.filter((s:{recipeId:number})=>s.recipeId===m.drink.RecipeId)
 expect(matching).toHaveLength(1);expect(matching[0].cupsSold).toBe(11);expect(matching[0].recipeVersionId).toBe(m.drink.VersionId)
 await login(page,'branchmgr');await page.goto('/store-manager/branch-inventory');await expect(page.getByTestId('serving-'+m.drink.RecipeId)).toContainText('Ghi nhận trạng thái từ')
 await page.reload();expect((await read()).serving.find(s=>s.recipeId===m.drink.RecipeId)!.observedSince).toBe(dish.observedSince)
 for(const width of [1440,768,390,360]){await page.setViewportSize({width,height:900});expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true)}
 await page.goto('/store-manager/workshops');await page.getByLabel('Loại thiết bị buổi học (nếu cần)',{exact:true}).selectOption(m.equipment)
 await expect(page.getByLabel('Máy dùng cho buổi học (tùy chọn)',{exact:true}).getByRole('option',{name:/DEMO-MACHINE-1/})).toHaveCount(1)
 const proof=JSON.parse(fs.readFileSync('D:/capstone/BrewForge-task-artifacts/direct-workshop-proof.json','utf8'))
 const c=await browser.newContext(),learner=await c.newPage();await login(learner,proof.username);await learner.goto('/barista/workshops')
 await expect(learner.getByRole('heading',{name:'Workshop thực hành',exact:true})).toBeVisible()
 for(const width of [1440,768,390,360]){await learner.setViewportSize({width,height:900});expect(await learner.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true)}
 const learnerAuth=await request.post(api+'/auth/login',{data:{username:proof.username,password:'Test-Only-Passw0rd'}}),lh={Authorization:'Bearer '+(await learnerAuth.json()).accessToken}
 const certificates=await(await request.get(api+'/me/certificates',{headers:lh})).json(),certificate=certificates.find((x:{enrollmentId:number})=>x.enrollmentId===proof.enrolled[0])
 expect(certificate.status).toBe('VALID');expect(certificate.userId).toBe(proof.userId);expect(certificate.recipeVersionId).toBe(m.workshopVersionId);expect(certificates.some((x:{courseId:number})=>proof.inductionCourseIds.includes(x.courseId))).toBe(false)
 await learner.goto('/barista/certificates');await expect(learner.getByText(certificate.courseTitle,{exact:true}).first()).toBeVisible();await learner.reload();await expect(learner.getByText(certificate.courseTitle,{exact:true}).first()).toBeVisible()
 fs.writeFileSync('D:/capstone/BrewForge-task-artifacts/final-ui-evidence.json',JSON.stringify({status:'PASS_LIVE_UI',database:m.database,health,counter:870,sale:matching[0],serving:dish,certificate,noInductionCertificate:true,widths:[1440,768,390,360]},null,2));await c.close()
})
async function login(page:Page,username:string){await page.goto('/login');await page.locator('#username').fill(username);await page.locator('#password').fill('Test-Only-Passw0rd');await page.getByRole('button',{name:'Đăng nhập',exact:true}).click();await page.waitForURL(/dashboard/)}
const section=(page:Page,name:string)=>page.locator('section').filter({has:page.getByRole('heading',{name,exact:true})})

test('W05 workshop machine warning and branch cancellation preserve roster in UI',async({page,request})=>{
 test.skip(!enabled,'Owned isolated host required');test.setTimeout(90000)
 const auth=await request.post(api+'/auth/login',{data:{username:'branchmgr',password:'Test-Only-Passw0rd'}}),headers={Authorization:'Bearer '+(await auth.json()).accessToken}
 const before=await(await request.get(api+'/workshops',{headers})).json(),requirement=before.find((x:{session:{courseId:number}})=>x.session.courseId===4).requirement
 const start=new Date(Date.now()+5*86400000),sessionResponse=await request.post(api+'/workshops',{headers,data:{requirementId:requirement.id,branchId:m.drink.BranchId,startsAt:start.toISOString(),endsAt:new Date(start.getTime()+1800000).toISOString(),timeZone:'Asia/Ho_Chi_Minh',room:'MACHINE-'+Date.now(),address:'Quầy demo A',capacity:1,draft:false,equipmentClass:m.equipment,assetId:1}})
 expect(sessionResponse.ok()).toBe(true);const id=(await sessionResponse.json()).id
 expect((await request.post(api+`/workshops/${id}/participants`,{headers,data:{enrollmentIds:[6]}})).status()).toBe(204)
 await login(page,'branchmgr');await page.goto('/store-manager/branch-inventory')
 const form=section(page,'Báo hỏng / đưa vào sử dụng lại');await form.getByLabel('Tài sản',{exact:true}).selectOption('1');await form.getByLabel('Trạng thái thiết bị').selectOption('BROKEN');await form.getByLabel('Lý do xác nhận').fill('Máy đã chọn cho workshop hỏng')
 let pending=page.waitForResponse(r=>r.url().endsWith('/assets/1/status')&&r.request().method()==='PUT');await form.getByRole('button',{name:'Lưu trạng thái thiết bị'}).click();expect((await pending).ok()).toBe(true)
 await page.goto('/store-manager/workshops?session='+id);await expect(page.getByText(/Thiết bị buổi học không hoạt động/)).toBeVisible()
 await page.getByText('Đổi lịch / máy phù hợp hoặc hủy buổi',{exact:true}).click();await page.getByLabel('Lý do hủy do cửa hàng / máy hỏng',{exact:true}).fill('Hủy do máy hỏng; quản lý sẽ lập buổi bù')
 pending=page.waitForResponse(r=>r.url().endsWith(`/${id}/cancel`)&&r.request().method()==='POST');await page.getByRole('button',{name:'Hủy buổi, giữ lịch sử và danh sách'}).click();expect((await pending).status()).toBe(204)
 await page.reload();const after=await(await request.get(api+'/workshops',{headers})).json(),cancelled=after.find((x:{session:{id:number}})=>x.session.id===id)
 expect(cancelled.session.state).toBe('CANCELLED');expect(cancelled.participants.map((p:{participant:{enrollmentId:number;attendance:string|null}})=>({enrollmentId:p.participant.enrollmentId,attendance:p.participant.attendance}))).toEqual([{enrollmentId:6,attendance:null}])
 expect((await request.put(api+'/branch-inventory/assets/1/status',{headers,data:{status:'WORKING',reason:'Kết thúc fixture kiểm thử máy; đã xác nhận sử dụng lại'}})).ok()).toBe(true)
 fs.writeFileSync('D:/capstone/BrewForge-task-artifacts/workshop-machine-ui-evidence.json',JSON.stringify({status:'PASS_LIVE_UI',database:m.database,sessionId:id,roster:[6],state:'CANCELLED',attendance:null,machineRestored:true},null,2))
})
test('K01 real UI manual sales, correction, replenish, F5 and responsive',async({page,request})=>{
 test.skip(!enabled,'Owned isolated host required');test.setTimeout(180000)
 expect(m.database).toMatch(/^brewforge_test_[a-f0-9]{32}$/)
 const auth=await request.post(api+'/auth/login',{data:{username:'branchmgr',password:'Test-Only-Passw0rd'}})
 const headers={Authorization:'Bearer '+(await auth.json()).accessToken}
 await login(page,'branchmgr');await page.goto('/store-manager/branch-inventory')
 const receipt=section(page,'Nhập hàng theo lô')
 await expect(page.getByRole('heading',{name:'Kho chi nhánh',exact:true})).toBeVisible()
 await receipt.getByLabel('Nguyên liệu',{exact:true}).selectOption(String(m.drink.IngredientId))
 await receipt.getByLabel('Hạn dùng (còn dùng trong ngày)').fill('2026-12-10')
 const initialView=await(await request.get(api+'/branch-inventory',{headers})).json()
 for(const [location,quantity] of [['COUNTER','2000'],['STORE','1000']]){
  if(initialView.lots.some((x:{lot:{lotCode:string}})=>x.lot.lotCode==='UI-MILK-'+location)) continue
  await receipt.getByLabel('Mã lô',{exact:true}).fill('UI-MILK-'+location)
  await receipt.getByLabel('Số lượng nhập').fill(quantity!);await receipt.getByLabel('Vị trí nhận').selectOption(location!)
  const pending=page.waitForResponse(r=>r.url().endsWith('/branch-inventory/lots')&&r.request().method()==='POST')
  await receipt.getByRole('button',{name:'Ghi phiếu nhập'}).click();expect((await pending).ok()).toBe(true)
 }
 await page.goto('/store-manager/sales')
 const existing=await(await request.get(api+'/sales?size=100',{headers})).json()
 const prior=existing.items.find((s:{recipeId:number})=>s.recipeId===m.drink.RecipeId)
 const dialog=page.getByRole('dialog')
 if(prior){await page.getByRole('row').filter({hasText:m.drink.RecipeCode}).last().getByRole('button').click();await page.getByRole('button',{name:'Chỉnh sửa',exact:true}).click()}
 else{await page.getByRole('button',{name:'Thêm mới',exact:true}).click();await dialog.locator('[data-field=recipeId] select').selectOption(String(m.drink.RecipeId));await dialog.locator('#tradingDate').fill(new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Ho_Chi_Minh'}).format(new Date()))}
 await dialog.locator('#cupsSold').fill('10')
 await dialog.locator('button[type=submit]').click();await expect(dialog.getByRole('status')).toBeVisible();await dialog.getByRole('button',{name:'Đóng',exact:true}).last().click()
 const read=async()=>{const v=await(await request.get(api+'/branch-inventory',{headers})).json();return {counter:v.lots.filter((x:{lot:{ingredientId:number;location:string}})=>x.lot.ingredientId===m.drink.IngredientId&&x.lot.location==='COUNTER').reduce((n:number,x:{lot:{quantity:number}})=>n+x.lot.quantity,0),canServe:v.serving.find((s:{recipeId:number})=>s.recipeId===m.drink.RecipeId).canServe}}
 expect(await read()).toEqual({counter:200,canServe:true})
 if(!prior)await page.getByRole('row').filter({hasText:m.drink.RecipeCode}).last().getByRole('button').click()
 await page.getByRole('button',{name:'Chỉnh sửa',exact:true}).click();await dialog.locator('#cupsSold').fill('11');await dialog.locator('button[type=submit]').click();await expect(dialog.getByRole('status')).toBeVisible();await dialog.getByRole('button',{name:'Đóng',exact:true}).last().click()
 expect(await read()).toEqual({counter:20,canServe:false})
 await page.goto('/store-manager/branch-inventory');await expect(page.getByTestId('serving-'+m.drink.RecipeId)).toContainText('Tạm ngừng')
 const v=await(await request.get(api+'/branch-inventory',{headers})).json();const store=v.lots.find((x:{lot:{ingredientId:number;location:string}})=>x.lot.ingredientId===m.drink.IngredientId&&x.lot.location==='STORE').lot
 const move=section(page,'Tiếp quầy, hao hụt và điều chuyển');await move.getByLabel('Lô nguồn').selectOption(String(store.id));await move.getByLabel('Số lượng theo đơn vị cơ sở của lô').fill('1000');await move.getByRole('button',{name:'Xác nhận biến động'}).click()
 await expect(page.getByTestId('serving-'+m.drink.RecipeId)).toContainText('Phục vụ được');expect(await read()).toEqual({counter:1020,canServe:true})
 await page.reload();await expect(page.getByTestId('serving-'+m.drink.RecipeId)).toContainText('Phục vụ được')
 for(const width of [1440,768,390,360]){await page.setViewportSize({width,height:900});expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true)}
 fs.writeFileSync('D:/capstone/BrewForge-task-artifacts/k01-ui-evidence.json',JSON.stringify({status:'PASS_LIVE_UI',database:m.database,readback:await read(),widths:[1440,768,390,360]},null,2))
})
test('W01 authors two workshop requirements through course UI',async({page})=>{
 test.skip(!enabled,'Owned isolated host required');test.setTimeout(120000)
 await login(page,'trainer');await page.goto('/trainer/courses/'+m.workshopCourseId)
 const form=page.locator('section').filter({has:page.getByRole('heading',{name:/Workshop thực hành/})})
 for(const name of ['Vệ sinh và định lượng','Luyện kỹ thuật pha']){
  await form.getByLabel('Tên workshop').fill(name);await form.getByLabel('Kỹ năng cần luyện').fill('Vệ sinh, định lượng chính xác');await form.getByLabel('Tiêu chí đạt').fill('Đạt mọi kỹ năng trọng yếu');await form.getByLabel('Checklist trọng yếu (mỗi dòng một kỹ năng)').fill('Vệ sinh\nĐịnh lượng');await form.getByRole('button',{name:'Lưu workshop vào chương trình'}).click();await expect(form.getByRole('heading',{name:new RegExp(name)})).toBeVisible()
 }
 await page.reload();await expect(form.getByRole('heading',{name:/Workshop thực hành \(2 buổi\)/})).toBeVisible()
 for(const width of [1440,768,390,360]){await page.setViewportSize({width,height:900});expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true)}
})

test('W01 W02 W04 branch roster, assignment, acceptance, absence and makeup in UI',async({browser,request})=>{
 test.skip(!enabled,'Owned isolated host required');test.setTimeout(240000)
 const preparedFile='D:/capstone/BrewForge-task-artifacts/workshop-prepared.json'
 test.skip(!fs.existsSync(preparedFile),'Run course-authoring UI and owned host preparation first')
 const prepared=JSON.parse(fs.readFileSync(preparedFile,'utf8'))
 expect(prepared.courseId).toBe(m.workshopCourseId)
 const contexts:BrowserContext[]=[]
 async function actor(name:string){const c=await browser.newContext();contexts.push(c);const p=await c.newPage();await login(p,name);return p}
 const bm=await actor('branchmgr'),tm=await actor('trainingmgr'),trainer=await actor('trainer')
 const r=await request.post(api+'/auth/login',{data:{username:'trainer',password:'Test-Only-Passw0rd'}})
 const headers={Authorization:'Bearer '+(await r.json()).accessToken}
 const reqs=await(await request.get(api+`/workshops/courses/${m.workshopCourseId}/requirements`,{headers})).json()
 const enrolled=prepared.enrollmentIds as number[]
 const trainerUsers=await(await request.get(api+'/users/lookup?role=TRAINER',{headers})).json()
 const trainerId=trainerUsers.items.find((u:{username:string})=>u.username==='trainer').id
 await bm.goto('/store-manager/workshops');await tm.goto('/training-manager/workshops');await trainer.goto('/trainer/workshops')
 async function schedule(requirementId:number,index:number,participants:number[]){
  await bm.goto('/store-manager/workshops')
  const f=section(bm,'Lập buổi tại chi nhánh')
  await f.getByLabel('Khóa PRODUCT').selectOption(String(m.workshopCourseId));await f.getByLabel('Nội dung workshop').selectOption(String(requirementId))
  const start=new Date(Date.now()-2*86400000+index*3600000);const local=(d:Date)=>new Date(d.getTime()+7*3600000).toISOString().slice(0,16)
  await f.getByLabel('Bắt đầu (giờ Việt Nam)').fill(local(start));await f.getByLabel('Kết thúc (giờ Việt Nam)').fill(local(new Date(start.getTime()+1800000)))
  await f.getByLabel('Phòng / quầy').fill('Quầy demo '+index);await f.getByLabel('Địa chỉ cụ thể').fill('Chi nhánh A, quầy đào tạo, địa chỉ demo');await f.getByLabel('Sức chứa').fill(String(participants.length))
  const pending=bm.waitForResponse(r=>r.url().endsWith('/workshops')&&r.request().method()==='POST')
  await f.getByRole('button',{name:'Lưu lịch workshop'}).click();const response=await pending;expect(response.ok()).toBe(true);const id=(await response.json()).id
  await bm.getByRole('button',{name:'Xem buổi '+id,exact:true}).click()
  const roster=bm.getByRole('group',{name:/Chọn nhiều học viên/})
  for(const enrollment of participants)await roster.getByLabel(new RegExp('lượt '+enrollment+'$')).check()
  await bm.getByRole('button',{name:'Thêm học viên đã chọn'}).click()
  await expect.poll(async()=>{const list=await(await request.get(api+'/workshops',{headers})).json();return list.find((w:{session:{id:number}})=>w.session.id===id)?.participants.length??0}).toBe(0)
  // The trainer cannot see a session before assignment; manager UI keeps its roster.
  await expect(bm.getByText('Đã lưu và đọc lại lịch workshop.',{exact:true})).toBeVisible()
  return id
 }
 async function assign(id:number){await tm.reload();await tm.getByRole('button',{name:'Xem buổi '+id,exact:true}).click();await tm.getByLabel('Giảng viên đúng SOP và phạm vi').selectOption(String(trainerId));await tm.getByRole('button',{name:'Phân công / đổi giảng viên'}).click();await expect(tm.getByText('Đã lưu và đọc lại lịch workshop.',{exact:true})).toBeVisible()}
 async function reply(id:number,accept:boolean){await trainer.reload();await trainer.getByRole('button',{name:'Xem buổi '+id,exact:true}).click();await trainer.getByLabel('Lý do nhận / từ chối').fill(accept?'Nhận dạy theo lịch':'Bận, cần phân công lại');await trainer.getByRole('button',{name:accept?'Nhận buổi':'Từ chối, giữ học viên',exact:true}).click();await expect(trainer.getByText('Đã lưu và đọc lại lịch workshop.',{exact:true})).toBeVisible()}
 async function mark(id:number,enrollmentId:number,attendance:string){
  const list=await(await request.get(api+'/workshops',{headers})).json();const w=list.find((x:{session:{id:number}})=>x.session.id===id)
  const index=w.participants.findIndex((p:{participant:{enrollmentId:number}})=>p.participant.enrollmentId===enrollmentId)
  const f=trainer.locator('form').filter({has:trainer.getByLabel('Điểm danh',{exact:true})}).nth(index)
  await f.getByLabel('Điểm danh',{exact:true}).selectOption(attendance)
  if(attendance==='PRESENT')for(const checkbox of await f.getByRole('checkbox').all())await checkbox.check()
  await f.getByLabel('Lý do điểm danh / chỉnh sửa').fill(attendance==='PRESENT'?'Đã quan sát đủ kỹ năng':'Học viên vắng, cần học bù')
  await f.getByRole('button',{name:'Lưu điểm danh và kỹ năng'}).click();await expect(trainer.getByText('Đã lưu và đọc lại lịch workshop.',{exact:true})).toBeVisible()
 }
 const ids=[]
 for(let i=0;i<2;i++){
  const id=await schedule(reqs[i].id,i,enrolled);ids.push(id);await assign(id)
  if(i===0){await reply(id,false);await assign(id)}
  await reply(id,true);await mark(id,enrolled[0]!, 'PRESENT');await mark(id,enrolled[1]!,i===1?'ABSENT':'PRESENT')
 }
 const gate=async(id:number)=>(await request.get(api+`/workshops/enrollments/${id}/gate`,{headers})).json()
 await expect.poll(async()=>(await gate(enrolled[0]!)).eligible).toBe(true);expect((await gate(enrolled[1]!)).eligible).toBe(false)
 const blocked=await request.post(api+`/enrollments/${enrolled[1]}/practical-schedules`,{headers,data:{scheduledAt:new Date(Date.now()+86400000).toISOString(),location:'Quầy thi'}})
 expect(blocked.status()).toBe(409);expect((await blocked.json()).rule).toBe('WORKSHOP_REQUIRED')
 const makeup=await schedule(reqs[1].id,3,[enrolled[1]!]);await assign(makeup);await reply(makeup,true);await mark(makeup,enrolled[1]!,'PRESENT')
 await expect.poll(async()=>(await gate(enrolled[1]!)).eligible).toBe(true)
 const learner=await actor('trainee2');await learner.goto('/barista/workshops');await learner.getByRole('button',{name:'Xem buổi '+makeup,exact:true}).click();await expect(learner.getByText('Đã tham dự và đạt kỹ năng.',{exact:false})).toHaveCount(2)
 await learner.reload();await expect(learner.getByText('Chi nhánh A, quầy đào tạo, địa chỉ demo',{exact:true}).first()).toBeVisible()
 for(const width of [1440,768,390,360]){await learner.setViewportSize({width,height:900});expect(await learner.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true)}
 fs.writeFileSync('D:/capstone/BrewForge-task-artifacts/workshop-ui-evidence.json',JSON.stringify({status:'PASS_LIVE_UI',database:m.database,enrolled,sessions:ids,makeup,gates:await Promise.all(enrolled.map(gate))},null,2))
 for(const context of contexts)await context.close()
})

test('W03 actual lessons quiz booking video practical and certificate after workshops',async({browser,request})=>{
 test.skip(!enabled,'Owned isolated host required');test.setTimeout(240000)
 const proofFile=process.env.E2E_WORKSHOP_PROOF||'D:/capstone/BrewForge-task-artifacts/workshop-ui-evidence.json'
 test.skip(!fs.existsSync(proofFile),'Workshop UI flow required first')
 const proof=JSON.parse(fs.readFileSync(proofFile,'utf8'));expect(proof.database).toBe(m.database)
 const id=proof.enrolled[0] as number,username=proof.username??'trainee'
 const evidenceFile=process.env.E2E_W03_EVIDENCE||'D:/capstone/BrewForge-task-artifacts/w03-ui-evidence.json'
 const context=await browser.newContext(),learner=await context.newPage();await login(learner,username)
 const loginResponse=await request.post(api+'/auth/login',{data:{username,password:'Test-Only-Passw0rd'}})
 const headers={Authorization:'Bearer '+(await loginResponse.json()).accessToken}
 const me=await(await request.get(api+'/auth/me',{headers})).json()
 const retainedCertificates=await(await request.get(api+'/me/certificates',{headers})).json()
 const retained=retainedCertificates.find((c:{enrollmentId:number})=>c.enrollmentId===id)
 if(retained){
  expect(retained.recipeVersionId).toBe(m.workshopVersionId);expect(retained.status).toBe('VALID');expect(retained.userId).toBe(me.id)
  if(proof.inductionCourseIds)expect(retainedCertificates.some((c:{courseId:number})=>proof.inductionCourseIds.includes(c.courseId))).toBe(false)
  await learner.goto('/barista/certificates');await expect(learner.getByText(retained.courseTitle,{exact:true}).first()).toBeVisible();await learner.reload();await expect(learner.getByText(retained.courseTitle,{exact:true}).first()).toBeVisible()
  const freshContext=await browser.newContext(),fresh=await freshContext.newPage();await login(fresh,username);await fresh.goto('/barista/certificates');await expect(fresh.getByText(retained.courseTitle,{exact:true}).first()).toBeVisible()
  const videos=await(await request.get(api+`/enrollments/${id}/practical-videos`,{headers})).json()
  expect(videos.some((v:{evaluationId:number|null})=>v.evaluationId!==null)).toBe(true)
  fs.writeFileSync(evidenceFile,JSON.stringify({status:'PASS_LIVE_UI',database:m.database,username,enrollmentId:id,certificateId:retained.id,recipeVersionId:retained.recipeVersionId,syntheticVideo:true,resumedAfterCertificateDisplayAssertion:true,videos},null,2))
  await freshContext.close();await context.close();return
 }
 const modules=await(await request.get(api+`/enrollments/${id}/modules`,{headers})).json()
 for(const module of modules)for(const lesson of module.module.lessons){
  if(module.readLessonIds.includes(lesson.id))continue
  await learner.goto(`/barista/learning/${id}?lesson=${lesson.id}`)
  const pending=learner.waitForResponse(r=>r.url().endsWith(`/lessons/${lesson.id}/complete`)&&r.request().method()==='POST')
  await learner.getByRole('button',{name:'Đánh dấu hoàn thành bài',exact:true}).click();expect((await pending).ok()).toBe(true)
 }
 const attempts=await(await request.get(api+`/enrollments/${id}/quiz-attempts`,{headers})).json()
 if(!attempts.some((a:{passed:boolean})=>a.passed)){
  await learner.goto(`/barista/learning/${id}/quiz`);await expect(learner.getByRole('button',{name:'Nộp bài kiểm tra'})).toBeVisible()
  for(const answer of await learner.locator('input[type=radio][value=A]').all())await answer.check()
  const pending=learner.waitForResponse(r=>r.url().endsWith('/quiz-attempts')&&r.request().method()==='POST')
  await learner.getByRole('button',{name:'Nộp bài kiểm tra'}).click();expect((await(await pending).json()).passed).toBe(true)
 }
 const trainerContext=await browser.newContext(),trainer=await trainerContext.newPage();await login(trainer,'trainer');await trainer.goto('/trainer/assessment/'+id)
 await trainer.getByRole('button',{name:'Đặt lịch',exact:true}).click();let dialog=trainer.getByRole('dialog')
 await dialog.locator('#scheduledAt').fill(new Date(Date.now()+3600000+7*3600000).toISOString().slice(0,16));await dialog.locator('#location').fill('Chi nhánh A • Quầy thi thực hành')
 let pending=trainer.waitForResponse(r=>r.url().endsWith('/practical-schedules')&&r.request().method()==='POST')
 await dialog.locator('button[type=submit]').click();expect((await pending).status()).toBe(201);await dialog.locator('footer').getByRole('button',{name:'Đóng',exact:true}).click()
 await trainer.getByRole('button',{name:'Tải MP4 / MOV / WEBM',exact:true}).click();dialog=trainer.getByRole('dialog')
 await dialog.locator('#upload-file').setInputFiles('../backend/tests/BrewForge.Api.Tests/Fixtures/synthetic-practical.mp4')
 pending=trainer.waitForResponse(r=>r.url().endsWith('/practical-videos')&&r.request().method()==='POST')
 await dialog.locator('button[type=submit]').click();const uploaded=await pending;expect(uploaded.status()).toBe(201);const videoId=(await uploaded.json()).id
 await dialog.locator('footer').getByRole('button',{name:'Đóng',exact:true}).click()
 await trainer.locator('#evaluation-video').selectOption(String(videoId));await trainer.getByRole('button',{name:'Đánh giá thực hành',exact:true}).click();dialog=trainer.getByRole('dialog')
 for(const mark of await dialog.locator('select[id$=".passed"]').all())await mark.selectOption('true')
 for(const note of await dialog.locator('textarea[id$=".note"]').all())await note.fill('Kiểm thử kỹ thuật; video tổng hợp hợp lệ, không phải minh chứng năng lực người thật.')
 pending=trainer.waitForResponse(r=>r.url().endsWith('/practical-evaluation')&&r.request().method()==='POST')
 await dialog.locator('button[type=submit]').click();const evaluated=await pending;expect(evaluated.ok()).toBe(true);const result=await evaluated.json();expect(result.enrollmentState).toBe('PASSED');expect(result.certificateId).toBeGreaterThan(0)
 await learner.goto('/barista/certificates');await learner.reload()
 const certificates=await(await request.get(api+'/me/certificates',{headers})).json();const certificate=certificates.find((c:{id:number})=>c.id===result.certificateId)
 expect(certificate.enrollmentId).toBe(id);expect(certificate.recipeVersionId).toBe(m.workshopVersionId);expect(certificate.status).toBe('VALID')
 expect(certificate.userId).toBe(me.id)
 if(proof.inductionCourseIds)expect(certificates.some((c:{courseId:number})=>proof.inductionCourseIds.includes(c.courseId))).toBe(false)
 await expect(learner.getByText(certificate.courseTitle,{exact:true}).first()).toBeVisible()
 const freshContext=await browser.newContext(),fresh=await freshContext.newPage();await login(fresh,username);await fresh.goto('/barista/certificates');await expect(fresh.getByText(certificate.courseTitle,{exact:true}).first()).toBeVisible()
 fs.writeFileSync(evidenceFile,JSON.stringify({status:'PASS_LIVE_UI',database:m.database,username,enrollmentId:id,videoId,certificateId:result.certificateId,recipeVersionId:certificate.recipeVersionId,syntheticVideo:true},null,2))
 await freshContext.close();await trainerContext.close();await context.close()
})

test('K06 workshop actual usage retry and correction never add sales',async({page,request})=>{
 test.skip(!enabled,'Owned isolated host required');test.setTimeout(90000)
 const workshopProof=JSON.parse(fs.readFileSync('D:/capstone/BrewForge-task-artifacts/workshop-ui-evidence.json','utf8'));expect(workshopProof.database).toBe(m.database)
 const session=workshopProof.sessions[0] as number
 const loginResult=await request.post(api+'/auth/login',{data:{username:'branchmgr',password:'Test-Only-Passw0rd'}})
 const headers={Authorization:'Bearer '+(await loginResult.json()).accessToken}
 const read=async()=>(await request.get(api+'/branch-inventory',{headers})).json()
 const before=await read()
 const balance=(v:{lots:{lot:{ingredientId:number;location:string;quantity:number}}[]})=>v.lots.filter(x=>x.lot.ingredientId===m.drink.IngredientId&&x.lot.location==='COUNTER').reduce((n,x)=>n+x.lot.quantity,0)
 const reference=`workshop:${session};ingredient:${m.drink.IngredientId}`
 const prior=-before.entries.filter((e:{reference:string})=>e.reference===reference).reduce((n:number,e:{quantity:number})=>n+e.quantity,0)
 const origin=balance(before)+prior
 const salesBefore=await(await request.get(api+'/sales?size=100',{headers})).json()
 await login(page,'trainer');await page.goto('/trainer/workshops');await page.getByRole('button',{name:'Xem buổi '+session,exact:true}).click()
 const form=page.locator('form').filter({has:page.getByRole('heading',{name:'Xác nhận tổng nguyên liệu thực dùng (không tính doanh số)',exact:true})})
 await form.getByLabel('Nguyên liệu thực dùng',{exact:true}).selectOption(String(m.drink.IngredientId))
 await form.getByLabel('Lý do ghi / chỉnh tổng').fill('Xác nhận thực dùng, kiểm thử kỹ thuật')
 for(const total of [200,200,150]){
  await form.getByLabel('Tổng lượng thực dùng theo đơn vị cơ sở').fill(String(total))
  const pending=page.waitForResponse(r=>r.url().endsWith('/usage')&&r.request().method()==='PUT')
  await form.getByRole('button',{name:'Lưu tổng thực dùng'}).click();expect((await pending).status()).toBe(204)
  await expect.poll(async()=>balance(await read())).toBe(origin-total)
 }
 const salesAfter=await(await request.get(api+'/sales?size=100',{headers})).json();expect(salesAfter).toEqual(salesBefore)
 const after=await read()
 fs.writeFileSync('D:/capstone/BrewForge-task-artifacts/k06-ui-evidence.json',JSON.stringify({status:'PASS_LIVE_UI',database:m.database,origin,final:balance(after),totalActual:150,salesUnchanged:true},null,2))
})

test('Inventory keyboard, rejected receipt draft and refetch on mobile',async({page})=>{
 test.skip(!enabled,'Owned isolated host required');test.setTimeout(60000)
 await page.emulateMedia({reducedMotion:'reduce'});await page.setViewportSize({width:390,height:900})
 await login(page,'branchmgr');await page.goto('/store-manager/branch-inventory')
 const form=section(page,'Nhập hàng theo lô')
 await form.getByLabel('Nguyên liệu',{exact:true}).selectOption(String(m.drink.IngredientId))
 await form.getByLabel('Mã lô',{exact:true}).fill('UNSAVED-DRAFT');await page.keyboard.press('Tab');await expect(form.getByLabel('Ngày nhận',{exact:true})).toBeFocused()
 await form.getByLabel('Hạn dùng (còn dùng trong ngày)').fill('2026-12-10');await form.getByLabel('Số lượng nhập').fill('1');await form.getByLabel('Đơn vị nhập',{exact:true}).selectOption('g')
 const rejected=page.waitForResponse(r=>r.url().endsWith('/branch-inventory/lots')&&r.request().method()==='POST')
 await form.getByRole('button',{name:'Ghi phiếu nhập'}).click();expect((await rejected).status()).toBe(400)
 await expect(page.getByRole('alert')).toBeFocused();await expect(form.getByLabel('Mã lô',{exact:true})).toHaveValue('UNSAVED-DRAFT');await expect(form.getByLabel('Số lượng nhập')).toHaveValue('1')
 await page.evaluate(()=>window.dispatchEvent(new Event('focus')))
 await expect(form.getByLabel('Mã lô',{exact:true})).toHaveValue('UNSAVED-DRAFT');await expect(form.getByLabel('Đơn vị nhập',{exact:true})).toHaveValue('g')
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true)
})

test('Draft workshop handoff reaches the branch manager and saves without dates',async({browser,request})=>{
 test.skip(!enabled,'Owned isolated host required');test.setTimeout(120000)
 const response=await request.post(api+'/auth/login',{data:{username:'trainer',password:'Test-Only-Passw0rd'}})
 const headers={Authorization:'Bearer '+(await response.json()).accessToken}
 const courses=await(await request.get(api+'/courses?size=100',{headers})).json(),recipes=await(await request.get(api+'/recipes?size=100',{headers})).json()
 const recipe=recipes.items.find((r:{releasedVersionId:number|null})=>r.releasedVersionId&&!courses.items.some((c:{recipeVersionId:number})=>c.recipeVersionId===r.releasedVersionId))
 expect(recipe).toBeTruthy();const title='DRAFT_WORKSHOP_'+Date.now()
 const created=await request.post(api+'/courses',{headers,data:{courseType:'PRODUCT',recipeVersionId:recipe.releasedVersionId,title}});expect(created.status()).toBe(201);const courseId=(await created.json()).id
 const trainerContext=await browser.newContext(),trainer=await trainerContext.newPage();await login(trainer,'trainer');await trainer.goto('/trainer/courses/'+courseId)
 const requirements=trainer.locator('section').filter({has:trainer.getByRole('heading',{name:/Workshop thực hành/})})
 await requirements.getByLabel('Tên workshop').fill('Workshop dự kiến');await requirements.getByLabel('Kỹ năng cần luyện').fill('Định lượng');await requirements.getByLabel('Tiêu chí đạt').fill('Đạt kỹ năng trọng yếu');await requirements.getByLabel('Checklist trọng yếu (mỗi dòng một kỹ năng)').fill('Định lượng')
 let pending=trainer.waitForResponse(r=>r.url().endsWith('/requirements')&&r.request().method()==='POST')
 await requirements.getByRole('button',{name:'Lưu workshop vào chương trình'}).click();const requirementId=(await(await pending).json()).id
 await requirements.getByLabel('Chi nhánh lập đợt học đầu').selectOption(String(m.drink.BranchId))
 pending=trainer.waitForResponse(r=>r.url().endsWith('/request-scheduling')&&r.request().method()==='POST')
 await requirements.getByRole('button',{name:'Chuyển quản lý chi nhánh lập lịch'}).click();expect((await pending).status()).toBe(204)
 const bmContext=await browser.newContext(),bm=await bmContext.newPage();await login(bm,'branchmgr');await bm.goto('/store-manager/notifications')
 const notice=bm.locator('article').filter({hasText:title});await notice.getByRole('link',{name:'Mở nội dung liên quan'}).click();await expect(bm).toHaveURL(new RegExp('workshops\\?course='+courseId))
 const form=section(bm,'Lập buổi tại chi nhánh');await form.getByLabel('Nội dung workshop').selectOption(String(requirementId));await form.getByLabel('Lưu nháp, chưa gửi phân công').check()
 pending=bm.waitForResponse(r=>r.url().endsWith('/workshops')&&r.request().method()==='POST')
 await form.getByRole('button',{name:'Lưu lịch workshop'}).click();const draftResponse=await pending;expect(draftResponse.ok()).toBe(true);const draft=await draftResponse.json()
 expect(draft.state).toBe('DRAFT');expect(draft.startsAt).toBeNull();expect(draft.endsAt).toBeNull();await bm.reload();await expect(bm.getByRole('button',{name:'Xem buổi '+draft.id,exact:true})).toBeVisible()
 for(const width of [1440,768,390,360]){await bm.setViewportSize({width,height:900});expect(await bm.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true)}
 fs.writeFileSync('D:/capstone/BrewForge-task-artifacts/draft-ui-evidence.json',JSON.stringify({status:'PASS_LIVE_UI',database:m.database,courseId,requirementId,sessionId:draft.id,startsAt:draft.startsAt,state:draft.state},null,2))
 await trainerContext.close();await bmContext.close()
})

test('K02 CSV lost response replay and XLSX share manual sale stock basis',async({page,request})=>{
 test.skip(!enabled,'Owned isolated host required');test.setTimeout(120000)
 const loginResult=await request.post(api+'/auth/login',{data:{username:'branchmgr',password:'Test-Only-Passw0rd'}}),headers={Authorization:'Bearer '+(await loginResult.json()).accessToken}
 const view=async()=>(await request.get(api+'/branch-inventory',{headers})).json()
 const counter=(v:{lots:{lot:{ingredientId:number;location:string;quantity:number}}[]})=>v.lots.filter(x=>x.lot.ingredientId===m.drink.IngredientId&&x.lot.location==='COUNTER').reduce((n,x)=>n+x.lot.quantity,0)
 const before=counter(await view()),date=new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Ho_Chi_Minh'}).format(new Date())
 const header='branch_code,drink_code,trading_date,quantity\n',line=(cups:number)=>`B01,${m.drink.RecipeCode},${date},${cups}\n`
 await login(page,'branchmgr');await page.goto('/store-manager/sales')
 async function openFile(name:string,buffer:Buffer){await page.getByRole('button',{name:'Nhập CSV / XLSX',exact:true}).click();await page.getByRole('dialog').locator('#upload-file').setInputFiles({name,mimeType:name.endsWith('.xlsx')?'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet':'text/csv',buffer})}
 async function finish(){await page.getByRole('dialog').locator('footer').getByRole('button',{name:'Đóng',exact:true}).click()}
 let receipt:{accepted:number;rejected:number;jobId:string}|undefined,key='',requests=0
 await page.route('**/api/v1/sales/import',async route=>{requests++;if(requests===1){key=route.request().headers()['idempotency-key']!;const reply=await route.fetch();receipt=await reply.json();await route.abort('failed')}else await route.continue()})
 await openFile('partial-lost-response.csv',Buffer.from(header+line(12)+`B01,NO_SUCH_DRINK,${date},1\n`))
 await page.getByRole('dialog').locator('button[type=submit]').click();await expect(page.getByRole('dialog').getByRole('alert').first()).toBeVisible()
 expect(receipt?.accepted).toBe(1);expect(receipt?.rejected).toBe(1);expect(counter(await view())).toBe(before-180)
 let pending=page.waitForResponse(r=>r.url().endsWith('/sales/import')&&r.request().method()==='POST')
 await page.getByRole('dialog').locator('button[type=submit]').click();const replay=await pending;expect(replay.request().headers()['idempotency-key']).toBe(key);expect((await replay.json()).replayed).toBe(true);expect(counter(await view())).toBe(before-180);expect(requests).toBe(2);await finish();await page.unroute('**/api/v1/sales/import')
 await openFile('decrease.csv',Buffer.from(header+line(9)));pending=page.waitForResponse(r=>r.url().endsWith('/sales/import')&&r.request().method()==='POST');await page.getByRole('dialog').locator('button[type=submit]').click();expect((await pending).ok()).toBe(true);expect(counter(await view())).toBe(before+360);await finish()
 const rows=[['branch_code','drink_code','trading_date','quantity'],['B01',m.drink.RecipeCode,date,'11']]
 const sheet='<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetData>'+rows.map((row,i)=>`<row r="${i+1}">`+row.map((cell,j)=>`<c r="${String.fromCharCode(65+j)}${i+1}" t="inlineStr"><is><t>${cell}</t></is></c>`).join('')+'</row>').join('')+'</sheetData></worksheet>'
 const workbook=zipSync({'[Content_Types].xml':strToU8('<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/></Types>'),'_rels/.rels':strToU8('<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>'),'xl/workbook.xml':strToU8('<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="Sales" sheetId="1" r:id="rId1"/></sheets></workbook>'),'xl/_rels/workbook.xml.rels':strToU8('<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/></Relationships>'),'xl/worksheets/sheet1.xml':strToU8(sheet)})
 for(let i=0;i<2;i++){await openFile('same-total.xlsx',Buffer.from(workbook));pending=page.waitForResponse(r=>r.url().endsWith('/sales/import')&&r.request().method()==='POST');await page.getByRole('dialog').locator('button[type=submit]').click();expect((await(await pending).json()).accepted).toBe(1);expect(counter(await view())).toBe(before);await finish()}
 await page.reload();const sales=await(await request.get(api+`/sales?recipeId=${m.drink.RecipeId}&from=${date}&to=${date}`,{headers})).json();expect(sales.items).toHaveLength(1);expect(sales.items[0].cupsSold).toBe(11);expect(sales.items[0].recipeVersionId).toBe(m.drink.VersionId)
 fs.writeFileSync('D:/capstone/BrewForge-task-artifacts/k02-ui-evidence.json',JSON.stringify({status:'PASS_LIVE_UI',database:m.database,initialCounter:before,finalCounter:counter(await view()),saleId:sales.items[0].id,cupsSold:11,recipeVersionId:m.drink.VersionId,lostResponseAfterCommit:true,replayed:true},null,2))
})

test('Direct PRODUCT learner without induction enters theory and branch workshop roster',async({page,browser,request})=>{
 test.skip(!enabled,'Owned isolated host required');test.setTimeout(120000)
 async function auth(username:string){const response=await request.post(api+'/auth/login',{data:{username,password:'Test-Only-Passw0rd'}});expect(response.ok()).toBe(true);return{Authorization:'Bearer '+(await response.json()).accessToken}}
 const admin=await auth('admin'),trainer=await auth('trainer'),manager=await auth('branchmgr'),tm=await auth('trainingmgr')
 const username='wkdirect_'+Date.now().toString(36)
 const created=await request.post(api+'/users',{headers:admin,data:{username,email:username+'@example.test',password:'Test-Only-Passw0rd',fullName:'Học viên PRODUCT trực tiếp',role:'TRAINEE',branchId:m.drink.BranchId}});expect(created.status()).toBe(201);const userId=(await created.json()).id
 const learnerHeaders=await auth(username),certificates=await(await request.get(api+'/me/certificates',{headers:learnerHeaders})).json();expect(certificates).toEqual([])
 const inductionCourses=await(await request.get(api+'/courses?courseType=INDUCTION&size=100',{headers:trainer})).json()
 const assignment=await request.post(api+'/assignments',{headers:trainer,data:{courseId:m.workshopCourseId,branchId:m.drink.BranchId,employeeIds:[userId],allTrainees:false,deadline:'2026-12-10',reason:'PRODUCT trực tiếp, chưa học INDUCTION'}});expect(assignment.status()).toBe(201);const id=(await assignment.json()).enrollmentIds[0]
 const context=await browser.newContext(),learner=await context.newPage();await login(learner,username);await learner.goto('/barista/learning/'+id)
 const modules=await(await request.get(api+`/enrollments/${id}/modules`,{headers:learnerHeaders})).json();const lessonId=modules[0].module.lessons[0].id
 const completed=learner.waitForResponse(r=>r.url().endsWith(`/lessons/${lessonId}/complete`)&&r.request().method()==='POST');await learner.getByRole('button',{name:'Đánh dấu hoàn thành bài',exact:true}).click();expect((await completed).status()).toBe(200)
 const requirements=await(await request.get(api+`/workshops/courses/${m.workshopCourseId}/requirements`,{headers:trainer})).json(),trainerId=(await(await request.get(api+'/auth/me',{headers:trainer})).json()).id
 await login(page,'branchmgr');const sessions=[]
 for(let index=0;index<requirements.length;index++){
  const requirement=requirements[index],start=new Date(Date.now()-4*3600000+index*90*60000)
  const response=await request.post(api+'/workshops',{headers:manager,data:{requirementId:requirement.id,branchId:m.drink.BranchId,startsAt:start.toISOString(),endsAt:new Date(start.getTime()+60*60000).toISOString(),timeZone:'Asia/Ho_Chi_Minh',room:'DIRECT-'+username+'-'+index,address:'Chi nhánh A • PRODUCT trực tiếp',capacity:1,draft:false}});expect(response.ok()).toBe(true);const session=(await response.json()).id;sessions.push(session)
  await page.goto('/store-manager/workshops?session='+session)
  await page.getByRole('group',{name:/Chọn nhiều học viên/}).getByLabel(new RegExp('lượt '+id+'$')).check()
  const pending=page.waitForResponse(r=>r.url().endsWith(`/${session}/participants`)&&r.request().method()==='POST');await page.getByRole('button',{name:'Thêm học viên đã chọn'}).click();expect((await pending).status()).toBe(204)
  expect((await request.post(api+`/workshops/${session}/assign`,{headers:tm,data:{trainerId}})).status()).toBe(204)
  expect((await request.post(api+`/workshops/${session}/reply`,{headers:trainer,data:{accept:true,reason:'Fixture workshop, learner has no induction'}})).status()).toBe(204)
  const skills=Object.fromEntries((JSON.parse(requirement.criticalSkillsJson) as string[]).map(k=>[k,true]))
  expect((await request.put(api+`/workshops/${session}/participants/${id}`,{headers:trainer,data:{attendance:'PRESENT',skills,reason:'Technical fixture observation'}})).status()).toBe(204)
 }
 const gate=await(await request.get(api+`/workshops/enrollments/${id}/gate`,{headers:learnerHeaders})).json();expect(gate.eligible).toBe(true)
 fs.writeFileSync('D:/capstone/BrewForge-task-artifacts/direct-workshop-proof.json',JSON.stringify({database:m.database,enrolled:[id],username,userId,sessions,noInductionCertificate:true,inductionCourseIds:inductionCourses.items.map((c:{id:number})=>c.id),workshopObservationPreparedThroughOfficialApi:true,rosterAndFirstLesson:'PASS_LIVE_UI'},null,2))
 await context.close()
})

test('K03 K04 K05 expiry branch scope transit short receipt and machine recovery through UI',async({page,browser,request})=>{
 test.skip(!enabled,'Owned isolated host required');test.setTimeout(180000)
 async function auth(username:string){const r=await request.post(api+'/auth/login',{data:{username,password:'Test-Only-Passw0rd'}});expect(r.ok()).toBe(true);return{Authorization:'Bearer '+(await r.json()).accessToken}}
 const a=await auth('branchmgr'),b=await auth('branchmgr2'),admin=await auth('admin'),trainer=await auth('trainer')
 const read=async(headers:typeof a)=>(await(await request.get(api+'/branch-inventory',{headers})).json()) as Inventory
 const run=Date.now().toString(36),day=(offset=0)=>new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Ho_Chi_Minh'}).format(new Date(Date.now()+offset*86400000))
 const branchB=(await read(a)).destinations.find(x=>x.branchCode==='B02')!.id
 const ingredientResponse=await request.post(api+'/ingredients',{headers:admin,data:{ingredientCode:'TR-'+run,name:'Nguyên liệu điều chuyển '+run,unit:'ml',shelfLifeHours:24}});expect(ingredientResponse.status()).toBe(201);const transferIngredient=(await ingredientResponse.json()).id
 const receipt=async(headers:typeof a,ingredientId:number,quantity:number,location:string,lotCode:string,expiresOn=day(10),receivedOn=day(),unit='ml')=>{const r=await request.post(api+'/branch-inventory/lots',{headers,data:{ingredientId,quantity,unit,location,lotCode,expiresOn,receivedOn,commandKey:crypto.randomUUID()}});expect(r.ok()).toBe(true);return (await r.json()) as number}
 const sourceLot=await receipt(a,transferIngredient,1000,'STORE','TRANSIT-'+run)
 await login(page,'branchmgr');await page.goto('/store-manager/branch-inventory')
 let move=section(page,'Tiếp quầy, hao hụt và điều chuyển');await move.getByLabel('Lô nguồn').selectOption(String(sourceLot));await move.getByLabel('Nghiệp vụ').selectOption('transfer');await move.getByLabel('Chi nhánh nhận',{exact:true}).selectOption(String(branchB));await move.getByLabel('Số lượng theo đơn vị cơ sở của lô').fill('600');await move.getByLabel('Lý do',{exact:true}).fill('Điều chuyển demo A sang B')
 let pending=page.waitForResponse(r=>r.url().endsWith(`/${sourceLot}/transfer`)&&r.request().method()==='POST');await move.getByRole('button',{name:'Xác nhận biến động'}).click();const transferId=await(await pending).json()
 expect((await read(a)).lots.find(x=>x.lot.id===sourceLot)!.lot.quantity).toBe(400)
 expect((await read(b)).lots.filter(x=>x.lot.ingredientId===transferIngredient)).toHaveLength(0)
 expect((await read(b)).transfers.find(x=>x.id===transferId)!.status).toBe('IN_TRANSIT')
 expect((await request.post(api+`/branch-inventory/transfers/${transferId}/receive`,{headers:a,data:{quantity:550,reason:'Sai chi nhánh',commandKey:crypto.randomUUID()}})).status()).toBe(404)
 const bContext=await browser.newContext(),bmB=await bContext.newPage();await login(bmB,'branchmgr2');await bmB.goto('/store-manager/branch-inventory')
 const receive=section(bmB,'Xác nhận thực nhận điều chuyển');await receive.getByLabel('Phiếu đang đi tới chi nhánh').selectOption(String(transferId));await receive.getByLabel('Số thực nhận').fill('550');await receive.getByLabel('Ghi chú đối soát nhận thiếu').fill('Thực nhận 550, thiếu 50')
 pending=bmB.waitForResponse(r=>r.url().endsWith(`/${transferId}/receive`)&&r.request().method()==='POST');await receive.getByRole('button',{name:'Xác nhận nhận hàng'}).evaluate(button=>{(button as HTMLButtonElement).click();(button as HTMLButtonElement).click()});expect((await pending).ok()).toBe(true)
 await expect.poll(async()=>(await read(b)).lots.filter(x=>x.lot.ingredientId===transferIngredient).reduce((n,x)=>n+x.lot.quantity,0)).toBe(550);await bmB.reload()
 // Equipment writes are UI actions; prepare only the owned technical fixture's starting status.
 const machines=(await read(a)).assets.filter(x=>x.equipmentClass===m.equipment)
 expect(machines).toHaveLength(2)
 for(const machine of machines)expect((await request.put(api+`/branch-inventory/assets/${machine.id}/status`,{headers:a,data:{status:'WORKING',reason:'Chuẩn bị fixture kỹ thuật'}})).ok()).toBe(true)
 const serving=(v:Inventory,id:number)=>v.serving.find(x=>x.recipeId===id)!
 async function machineState(id:number,status:string){const form=section(page,'Báo hỏng / đưa vào sử dụng lại');await form.getByLabel('Tài sản',{exact:true}).selectOption(String(id));await form.getByLabel('Trạng thái thiết bị').selectOption(status);await form.getByLabel('Lý do xác nhận').fill('Kiểm thử: '+status);const response=page.waitForResponse(r=>r.url().endsWith(`/${id}/status`)&&r.request().method()==='PUT');await form.getByRole('button',{name:'Lưu trạng thái thiết bị'}).click();expect((await response).ok()).toBe(true)}
 async function hold(ingredientId:number,active:boolean){const form=section(page,'Báo hết nguyên liệu / dừng thủ công');await form.getByLabel('Nguyên liệu hết tại quầy').selectOption(String(ingredientId));await form.getByLabel('Hành động').selectOption(String(active));await form.getByLabel('Lý do đặt / gỡ').fill(active?'Quầy báo hết, cần xác nhận lại':'Đã kiểm tra và gỡ lý do này');const response=page.waitForResponse(r=>r.url().endsWith('/holds')&&r.request().method()==='PUT');await form.getByRole('button',{name:'Xác nhận phục vụ'}).click();expect((await response).ok()).toBe(true)}
 await page.reload();expect(serving(await read(a),m.drink.RecipeId).canServe).toBe(true)
 await machineState(machines[0]!.id,'BROKEN');expect(serving(await read(a),m.drink.RecipeId).canServe).toBe(true)
 await machineState(machines[1]!.id,'BROKEN');expect(serving(await read(a),m.drink.RecipeId).canServe).toBe(false)
 await hold(m.drink.IngredientId,true);await machineState(machines[0]!.id,'WORKING');expect(serving(await read(a),m.drink.RecipeId).canServe).toBe(false)
 await hold(m.drink.IngredientId,false);expect(serving(await read(a),m.drink.RecipeId).canServe).toBe(true);await machineState(machines[1]!.id,'WORKING')
 // Prepare the two established drinks' other ingredients/machines through official APIs.
 const recipes=await(await request.get(api+'/recipes?size=100',{headers:trainer})).json()
 const milkRecipe=recipes.items.find((r:{recipeCode:string})=>r.recipeCode==='R07'),blackRecipe=recipes.items.find((r:{recipeCode:string})=>r.recipeCode==='R05')
 const milkVersion=await(await request.get(api+`/recipe-versions/${milkRecipe.releasedVersionId}`,{headers:trainer})).json() as RecipeVersionDto
 const blackVersion=await(await request.get(api+`/recipe-versions/${blackRecipe.releasedVersionId}`,{headers:trainer})).json() as RecipeVersionDto
 const milk=milkVersion.steps.flatMap(s=>s.ingredients).find(i=>(i.ingredientCode??'').includes('MILK')||/milk|sữa/i.test(i.ingredientName??''))!;expect(milk).toBeTruthy()
 const catalog=(await read(a)).ingredients,unit=catalog.find(i=>i.id===milk.ingredientId)!.unit,needs=new Map<number,number>()
 for(const version of [milkVersion,blackVersion]){const ownNeeds=new Map<number,number>();for(const i of version.steps.flatMap(s=>s.ingredients)){const factor=i.unit==='kg'||i.unit==='l'?1000:i.unit==='mg'?0.001:1;ownNeeds.set(i.ingredientId,(ownNeeds.get(i.ingredientId)??0)+i.quantity*factor)}for(const [id,q] of ownNeeds)needs.set(id,Math.max(needs.get(id)??0,q))}
 const equipment=[...new Set([milkVersion,blackVersion].flatMap(v=>v.steps.map(s=>s.equipmentClass)).filter((x):x is string=>!!x))]
 let expired=0
 for(const [branch,headers] of [['A',a],['B',b]] as const){
  const state=await read(headers)
  for(const type of equipment)if(!state.assets.some(x=>x.equipmentClass===type&&x.status==='WORKING'))expect((await request.post(api+'/branch-inventory/assets',{headers,data:{equipmentClass:type,assetCode:'OPS-'+branch+'-'+run+'-'+type,location:'Quầy demo'}})).ok()).toBe(true)
  for(const [id,q] of needs){const baseUnit=catalog.find(i=>i.id===id)!.unit;if(branch==='A'&&id===milk.ingredientId)expired=await receipt(headers,id,500,'COUNTER','EXPIRED-'+run,day(-1),day(-2),baseUnit);else await receipt(headers,id,q*100,'COUNTER','READY-'+branch+'-'+id+'-'+run,day(10),day(),baseUnit)}
 }
 await receipt(a,milk.ingredientId,2000,'STORE','STORE-MILK-'+run,day(10),day(),unit)
 expect(serving(await read(a),milkRecipe.id).canServe).toBe(false);expect(serving(await read(a),blackRecipe.id).canServe).toBe(true);expect(serving(await read(b),milkRecipe.id).canServe).toBe(true)
 await page.reload();const receiveMilk=section(page,'Nhập hàng theo lô');await receiveMilk.getByLabel('Nguyên liệu',{exact:true}).selectOption(String(milk.ingredientId));await receiveMilk.getByLabel('Mã lô',{exact:true}).fill('FRESH-MILK-'+run);await receiveMilk.getByLabel('Hạn dùng (còn dùng trong ngày)').fill(day(10));await receiveMilk.getByLabel('Số lượng nhập').fill(String(needs.get(milk.ingredientId)!*100));await receiveMilk.getByLabel('Đơn vị nhập',{exact:true}).selectOption(unit);await receiveMilk.getByLabel('Vị trí nhận').selectOption('COUNTER')
 pending=page.waitForResponse(r=>r.url().endsWith('/branch-inventory/lots')&&r.request().method()==='POST');await receiveMilk.getByRole('button',{name:'Ghi phiếu nhập'}).click();expect((await pending).ok()).toBe(true);expect(serving(await read(a),milkRecipe.id).canServe).toBe(true)
 move=section(page,'Tiếp quầy, hao hụt và điều chuyển');await move.getByLabel('Lô nguồn').selectOption(String(expired));await move.getByLabel('Nghiệp vụ').selectOption('waste');await move.getByLabel('Số lượng theo đơn vị cơ sở của lô').fill('500');await move.getByLabel('Lý do',{exact:true}).fill('Hủy vật lý lô đã hết hạn')
 pending=page.waitForResponse(r=>r.url().endsWith(`/${expired}/waste`)&&r.request().method()==='POST');await move.getByRole('button',{name:'Xác nhận biến động'}).evaluate(button=>{(button as HTMLButtonElement).click();(button as HTMLButtonElement).click()});expect((await pending).ok()).toBe(true)
 await hold(milk.ingredientId,true);const stopped=serving(await read(a),milkRecipe.id);expect(stopped.canServe).toBe(false);expect(stopped.reasons.join(' ')).toContain('cần tiếp quầy');expect(serving(await read(a),blackRecipe.id).canServe).toBe(true);expect(serving(await read(b),milkRecipe.id).canServe).toBe(true)
 await hold(milk.ingredientId,false);await page.reload();expect(serving(await read(a),milkRecipe.id).canServe).toBe(true)
 const finalA=await read(a),finalB=await read(b);expect(finalA.entries.filter(e=>e.lotId===expired&&e.reason==='EXPIRED_DISPOSAL')).toHaveLength(1)
 fs.writeFileSync('D:/capstone/BrewForge-task-artifacts/operations-ui-evidence.json',JSON.stringify({status:'PASS_LIVE_UI',database:m.database,transferId,transferIngredient,sourceBalance:400,received:550,short:50,expiredLotId:expired,expiredDisposalEntries:1,machines:machines.map(x=>x.id),milkRecipeId:milkRecipe.id,unrelatedRecipeId:blackRecipe.id,branchA:serving(finalA,milkRecipe.id).canServe,branchB:serving(finalB,milkRecipe.id).canServe},null,2))
 await bContext.close()
})
