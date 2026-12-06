import {test,expect,type Page} from '@playwright/test'
import fs from 'node:fs'
import process from 'node:process'
import {call,login,evidence,api,dir} from './inventory54.helpers.js'
const enabled=process.env.E2E_SWEEP52==='true',m=enabled?JSON.parse(fs.readFileSync(dir+'/demo-manifest.json','utf8')):null
const section=(page:Page,name:string)=>page.locator('section').filter({has:page.getByRole('heading',{name,exact:true})})
test.use({actionTimeout:15000})
test('SWEEP K01 clean branchC exact2000 200 20 1020 and other branch unchanged',async({page,request,browser})=>{
 test.skip(!enabled,'Owned isolated host required');test.setTimeout(180000)
 const primaryUser=JSON.parse(fs.readFileSync(dir+'/branchC-manager.json','utf8')).username;expect(m.database).toMatch(/^brewforge_test_[a-f0-9]{32}$/)
 const catalog=await call(request,primaryUser,'/branch-inventory'),recipes=await call(request,'trainer','/recipes?size=100'),black=recipes.items.find((r:{recipeCode:string;origin:string;id:number})=>r.origin==='EXISTING'&&catalog.serving.some((x:{recipeId:number})=>x.recipeId===r.id)),version=await call(request,'trainer','/recipe-versions/'+black.releasedVersionId)
 for(const username of [primaryUser,'branchmgr2']){
  const state=await call(request,username,'/branch-inventory'),equipment=[...new Set(version.steps.map((x:{equipmentClass:string|null})=>x.equipmentClass).filter(Boolean))] as string[]
  equipment.push(m.equipment)
  for(const equipmentClass of equipment)if(!state.assets.some((a:{equipmentClass:string;status:string})=>a.equipmentClass===equipmentClass&&a.status==='WORKING'))await call(request,username,'/branch-inventory/assets','POST',{equipmentClass,assetCode:'K01-'+username+'-'+equipmentClass,location:'Quầy nghiệm thu'})
  const ingredients=version.steps.flatMap((x:{ingredients:{ingredientId:number;quantity:number;unit:string}[]})=>x.ingredients)
  ingredients.push({ingredientId:m.water,quantity:200,unit:'ml'});if(username==='branchmgr2')ingredients.push({ingredientId:m.drink.IngredientId,quantity:20,unit:'ml'},{ingredientId:m.water,quantity:200,unit:'ml'})
  for(const item of ingredients){const baseUnit=catalog.ingredients.find((i:{id:number})=>i.id===item.ingredientId).unit;const factor=item.unit==='kg'||item.unit==='l'?1000:item.unit==='mg'?0.001:1;await call(request,username,'/branch-inventory/lots','POST',{ingredientId:item.ingredientId,lotCode:'K01-PREREQ-'+crypto.randomUUID(),quantity:item.quantity*factor*100,unit:baseUnit,location:'COUNTER',receivedOn:new Date().toISOString().slice(0,10),expiresOn:'2026-12-10',commandKey:crypto.randomUUID()})}
 }
 const otherBefore=await call(request,'branchmgr2','/branch-inventory');const bContext=await browser.newContext(),other=await bContext.newPage();await login(other,'branchmgr2');await other.goto('/store-manager/branch-inventory');await expect(other.getByTestId('serving-'+m.drink.RecipeId)).toContainText('Phục vụ được')
 const auth=await request.post(api+'/auth/login',{data:{username:primaryUser,password:'Test-Only-Passw0rd'}})
 const headers={Authorization:'Bearer '+(await auth.json()).accessToken}
 await login(page,primaryUser);await page.goto('/store-manager/branch-inventory')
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
 const initialMilk=await call(request,primaryUser,'/branch-inventory');expect(initialMilk.lots.filter((x:{lot:{ingredientId:number;location:string}})=>x.lot.ingredientId===m.drink.IngredientId&&x.lot.location==='COUNTER').reduce((n:number,x:{lot:{quantity:number}})=>n+x.lot.quantity,0)).toBe(2000);const existing=await(await request.get(api+'/sales?size=100',{headers})).json()
 const prior=existing.items.find((s:{recipeId:number})=>s.recipeId===m.drink.RecipeId)
 const dialog=page.getByRole('dialog')
 if(prior){await page.getByRole('row').filter({hasText:m.drink.RecipeCode}).last().getByRole('button').click();await page.getByRole('button',{name:'Chỉnh sửa',exact:true}).click()}
 else{await page.getByRole('button',{name:'Thêm mới',exact:true}).click();await dialog.locator('[data-field=recipeId] select').selectOption(String(m.drink.RecipeId));await dialog.locator('#tradingDate').fill(new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Ho_Chi_Minh'}).format(new Date()))}
 await dialog.locator('#cupsSold').fill('10')
 await dialog.locator('button[type=submit]').click();await expect(dialog.getByRole('status')).toBeVisible();await dialog.getByRole('button',{name:'Đóng',exact:true}).last().click()
 const read=async()=>{const v=await(await request.get(api+'/branch-inventory',{headers})).json();return {counter:v.lots.filter((x:{lot:{ingredientId:number;location:string}})=>x.lot.ingredientId===m.drink.IngredientId&&x.lot.location==='COUNTER').reduce((n:number,x:{lot:{quantity:number}})=>n+x.lot.quantity,0),canServe:v.serving.find((s:{recipeId:number})=>s.recipeId===m.drink.RecipeId).canServe}}
 expect(await read()).toEqual({counter:200,canServe:true})
 await page.goto('/store-manager/branch-inventory');await expect(page.getByTestId('serving-'+m.drink.RecipeId)).toContainText('Phục vụ được');await expect(page.getByText(/200 ml theo sổ/).first()).toBeVisible();await page.reload()
 await page.goto('/store-manager/sales');await page.getByRole('row').filter({hasText:m.drink.RecipeCode}).last().getByRole('button').click()


 await page.getByRole('button',{name:'Chỉnh sửa',exact:true}).click();await dialog.locator('#cupsSold').fill('11');await dialog.locator('button[type=submit]').click();await expect(dialog.getByRole('status')).toBeVisible();await dialog.getByRole('button',{name:'Đóng',exact:true}).last().click()
 expect(await read()).toEqual({counter:20,canServe:false})
 await page.reload();await page.goto('/store-manager/branch-inventory');await expect(page.getByTestId('serving-'+m.drink.RecipeId)).toContainText('Tạm ngừng');await expect(page.getByText(/20 ml theo sổ/).first()).toBeVisible();await expect(page.getByTestId('serving-'+black.id)).toContainText('Phục vụ được');await other.reload();await expect(other.getByTestId('serving-'+m.drink.RecipeId)).toContainText('Phục vụ được');await page.reload()
 const v=await(await request.get(api+'/branch-inventory',{headers})).json();const store=v.lots.find((x:{lot:{ingredientId:number;location:string}})=>x.lot.ingredientId===m.drink.IngredientId&&x.lot.location==='STORE').lot
 const move=section(page,'Tiếp quầy, hao hụt và điều chuyển');await move.getByLabel('Lô nguồn').selectOption(String(store.id));await move.getByLabel('Số lượng theo đơn vị cơ sở của lô').fill('1000');await move.getByRole('button',{name:'Xác nhận biến động'}).click()
 await expect(page.getByTestId('serving-'+m.drink.RecipeId)).toContainText('Phục vụ được');expect(await read()).toEqual({counter:1020,canServe:true})
 await page.reload();await expect(page.getByTestId('serving-'+m.drink.RecipeId)).toContainText('Phục vụ được')
 for(const width of [1440,768,390,360]){await page.setViewportSize({width,height:900});expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true)}
 evidence('K01',{status:'PASS_LIVE_UI',role:'BRANCH_MANAGER',route:'/store-manager/sales; /store-manager/branch-inventory',data:{recipeId:m.drink.RecipeId,ingredientId:m.drink.IngredientId},expected:[200,20,1020],actual:[200,20,1020],readback:await read(),unrelatedBlackRecipeId:black.id,branchBUnchanged:true,prerequisites:'Fresh owned UUID fixture; branch B historical launch/certificate through guarded test harness, other ingredients/assets via official API'})
 const otherAfter=await call(request,'branchmgr2','/branch-inventory');expect(otherAfter.lots).toEqual(otherBefore.lots);await bContext.close()
 fs.writeFileSync(dir+'/k01-ui-evidence.json',JSON.stringify({status:'PASS_LIVE_UI',database:m.database,readback:await read(),widths:[1440,768,390,360]},null,2))
})

