import {test,expect} from '@playwright/test'
import fs from 'node:fs'
import process from 'node:process'
test('Current pilot runtime retains decision and advertises demo creation without mutating data',async({page})=>{
 test.skip(process.env.E2E_PILOT_TEN_MINUTES!=='true','Owned completed demo only');test.setTimeout(60000)
 const result=JSON.parse(fs.readFileSync('D:/capstone/BrewForge-task-artifacts/ui-acceptance-20261126/pilot10b-browser-result.json','utf8')),api='http://localhost:5115/api/v1'
 await page.goto('/login');await page.locator('#username').fill('rdmanager');await page.locator('#password').fill('Test-Only-Passw0rd');await page.getByRole('button',{name:'Đăng nhập',exact:true}).click();await page.waitForURL(/dashboard/)
 const read=page.waitForResponse(r=>r.url()===api+'/pilots/'+result.pilotId&&r.request().method()==='GET');await page.goto('/rd-manager/pilots/'+result.pilotId);const persisted=await(await read).json();expect(persisted).toMatchObject({state:'ENDED',decision:{decision:'ROLLOUT'},demoEndsAt:result.endsAt});await expect(page.getByRole('heading',{name:'Pilot trình diễn · 10 phút',exact:true})).toBeVisible();await expect(page.getByRole('button',{name:'Ghi quyết định',exact:true})).toHaveCount(0);await page.reload();await expect(page.getByRole('region',{name:'Pilot trình diễn'})).toContainText('Server đã xác nhận')
 await page.goto('/rd-manager/pilots');await page.getByRole('button',{name:'Thêm mới',exact:true}).click();await expect(page.getByRole('dialog').getByRole('combobox',{name:'Chế độ pilot',exact:true})).toBeVisible();await page.getByRole('dialog').getByRole('combobox',{name:'Chế độ pilot',exact:true}).selectOption('true');await expect(page.getByRole('dialog')).toContainText('số đầu kỳ0');page.once('dialog',async d=>{expect(d.type()).toBe('confirm');await d.accept()});await page.keyboard.press('Escape');await expect(page.getByRole('dialog')).toHaveCount(0)
})
