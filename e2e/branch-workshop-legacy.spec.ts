import {test,expect,type Page} from '@playwright/test'
import fs from 'node:fs'
import process from 'node:process'
const enabled=process.env.E2E_LEGACY_BRANCH==='true'
const legacyDir=process.env.BREWFORGE_LEGACY_ARTIFACTS??'D:/capstone/BrewForge-task-artifacts'
const m=enabled?JSON.parse(fs.readFileSync(legacyDir+'/legacy-branch-manifest.json','utf8')):null
const api=(process.env.E2E_API_BASE_URL??'http://localhost:5114').replace(/\/api\/v1\/?$/, '')+'/api/v1'
test.use({actionTimeout:15000})
async function login(page:Page,username:string){await page.goto('/login');await page.locator('#username').fill(username);await page.locator('#password').fill('Test-Only-Passw0rd');await page.getByRole('button',{name:'Đăng nhập',exact:true}).click();await page.waitForURL(/dashboard/)}
test('W06 pre024 upgrade keeps old learning certificates and uncertain stock review',async({browser,request})=>{
 test.skip(!enabled,'Owned pre024 fixture required');test.setTimeout(120000)
 expect(m.database).toMatch(/^brewforge_test_[a-f0-9]{32}$/);expect(m.preScripts).toBe(23);expect(m.snapshots).toBe(0)
 const health=await(await request.get(api+'/system/info')).json();expect(health.ready).toBe(true);expect(health.environment).toBe('Testing');expect(health.database.appliedScripts).toBe(27)
 async function auth(username:string){const r=await request.post(api+'/auth/login',{data:{username,password:'Test-Only-Passw0rd'}});return{Authorization:'Bearer '+(await r.json()).accessToken}}
 const learnerHeaders=await auth('trainee'),managerHeaders=await auth('branchmgr')
 const certs=await(await request.get(api+'/me/certificates',{headers:learnerHeaders})).json();const oldCertificate=certs.find((c:{id:number})=>c.id===m.certificateId);expect(oldCertificate.status).toBe('VALID')
 const gate=await(await request.get(api+`/workshops/enrollments/${m.enrollmentId}/gate`,{headers:learnerHeaders})).json();expect(gate.items).toEqual([]);expect(gate.eligible).toBe(true)
 const c=await browser.newContext(),learner=await c.newPage();await login(learner,'trainee');await learner.goto('/barista/learning/'+m.enrollmentId);await expect(learner.getByRole('button',{name:'Đánh dấu hoàn thành bài',exact:true})).toBeEnabled();await learner.reload();await expect(learner.getByRole('button',{name:'Đánh dấu hoàn thành bài',exact:true})).toBeEnabled()
 await learner.goto('/barista/certificates');await expect(learner.getByText(oldCertificate.courseTitle,{exact:true}).first()).toBeVisible()
 const bmContext=await browser.newContext(),bm=await bmContext.newPage();await login(bm,'branchmgr');await bm.goto('/store-manager/branch-inventory')
 const before=await(await request.get(api+'/branch-inventory',{headers:managerHeaders})).json();const old=before.lots.find((l:{lot:{location:string;ingredientId:number}})=>l.lot.location==='REVIEW'&&l.lot.ingredientId===m.ingredientId)
 expect(old.lot.quantity).toBe(500);expect(old.lot.expiresOn).toBeNull();expect(old.usable).toBe(false)
 const form=bm.locator('section').filter({has:bm.getByRole('heading',{name:'Kiểm nhận tồn cũ chưa rõ lô/hạn',exact:true})})
 await form.getByLabel('Tồn cũ cần kiểm nhận').selectOption(String(old.lot.id));await form.getByLabel('Mã lô đã kiểm tra').fill('LEGACY-CHECKED');await form.getByLabel('Hạn dùng đã xác minh').fill('2026-12-10');await form.getByLabel('Số thực đếm để chuyển tiếp').fill('450');await form.getByLabel('Căn cứ kiểm nhận').fill('Kiểm thử kỹ thuật: nhãn lô và số đếm đã xác nhận')
 const pending=bm.waitForResponse(r=>r.url().endsWith('/reconcile')&&r.request().method()==='POST');await form.getByRole('button',{name:'Chốt kiểm nhận tồn cũ'}).click();expect((await pending).ok()).toBe(true)
 await bm.reload();const after=await(await request.get(api+'/branch-inventory',{headers:managerHeaders})).json();const confirmed=after.lots.find((l:{lot:{lotCode:string}})=>l.lot.lotCode==='LEGACY-CHECKED')
 expect(confirmed.lot.quantity).toBe(450);expect(confirmed.lot.location).toBe('STORE');expect(confirmed.usable).toBe(true);expect(after.lots.find((l:{lot:{id:number}})=>l.lot.id===old.lot.id).lot.quantity).toBe(0)
 const certificatesAfter=await(await request.get(api+'/me/certificates',{headers:learnerHeaders})).json();expect(certificatesAfter.find((c:{id:number})=>c.id===m.certificateId)).toEqual(oldCertificate)
 fs.writeFileSync(legacyDir+'/legacy-ui-evidence.json',JSON.stringify({status:'PASS_LIVE_UI',database:m.database,preScripts:23,schema:26,oldEnrollmentId:m.enrollmentId,oldCertificateId:m.certificateId,workshopGate:gate,reviewBefore:{id:old.lot.id,quantity:500,expiresOn:null,usable:false},confirmed:{id:confirmed.lot.id,quantity:450,location:'STORE'},certificatesUnchanged:true},null,2))
 await c.close();await bmContext.close()
})
