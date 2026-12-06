import {test,expect} from '@playwright/test'
import process from 'node:process'
import {Actors,call,submit,fill,tag,evidence} from './inventory54.helpers.js'
test.beforeEach(()=>test.skip(process.env.E2E_INVENTORY54!=='true','Owned inventory only'))
const configs=[
 {id:'M02',role:'admin',prefix:'/admin',resource:'branches',endpoint:'/branches',codeField:'branchCode',action:'Đóng chi nhánh',end:'CLOSED',values:{address:'Địa chỉ tổng hợp',status:'ACTIVE'}},
 {id:'M03',role:'admin',prefix:'/admin',resource:'ingredients',endpoint:'/ingredients',codeField:'ingredientCode',action:'Ngưng sử dụng',end:'INACTIVE',values:{unit:'g',shelfLifeHours:'168',storageRule:'Kho test riêng',status:'ACTIVE',brewTempMinC:'80',brewTempMaxC:'95'}},
 {id:'M04',role:'admin',prefix:'/admin',resource:'equipment',endpoint:'/equipment-classes',codeField:'equipmentCode',action:'Ngưng sử dụng',end:'INACTIVE',values:{equipmentClass:'',minThreshold:'1',maxThreshold:'20',dosingUnit:'g',status:'ACTIVE'}},
 {id:'M05',role:'admin',prefix:'/admin',resource:'categories',endpoint:'/categories',codeField:'code',action:'Ngưng sử dụng',end:'INACTIVE',values:{kind:'DRINK',status:'ACTIVE'}},
 {id:'M06',role:'rdspec',prefix:'/rd-specialist',resource:'products',endpoint:'/products',codeField:'productCode',action:'Ngưng sản phẩm',end:'INACTIVE',values:{description:'Sản phẩm tổng hợp độc lập',status:'ACTIVE'}},
] as const
for(const c of configs)test(c.id+' create edit deactivate reference and authorization through UI',async({browser,request})=>{
 test.setTimeout(120000);const actors=new Actors(browser),page=await actors.page(c.role),code=c.id+Date.now().toString(36).toUpperCase(),hasName=c.id!=='M04',values:Record<string,string>={...c.values,[c.codeField]:code,...(hasName?{name:tag()+' '+c.id}:{equipmentClass:code})}
 if(c.id==='M06'){const category=await call(request,'admin','/categories','POST',{kind:'DRINK',code:'C'+code,name:tag()+' PRODUCT CATEGORY',status:'ACTIVE'},201);values.categoryId=String(category.id)}
 await page.goto(c.prefix+'/'+c.resource);await page.getByRole('button',{name:'Thêm mới',exact:true}).click();await fill(page,values)
 const invalid=hasName?'name':'maxThreshold',valid=hasName?values.name!:'20';await fill(page,{[invalid]:hasName?'':'0'});await page.getByRole('dialog').locator('button[type=submit]').click();await expect(page.getByRole('dialog').getByRole('alert').first()).toBeVisible();await expect(page.getByRole('dialog').locator('[id="'+c.codeField+'"]').first()).toHaveValue(code);await fill(page,{[invalid]:valid});const created=await submit(page,c.endpoint,201)
 const changed=tag()+' '+c.id+' EDITED';await page.goto(c.prefix+'/'+c.resource+'/'+created.id);await page.getByRole('button',{name:'Chỉnh sửa',exact:true}).click();await fill(page,hasName?{name:changed}: {maxThreshold:'25'});if(c.id==='M03')await fill(page,{shelfLifeHours:'144'});const edited=await submit(page,c.endpoint+'/'+created.id);await page.reload();await expect(page.locator('main')).toContainText(hasName?changed:code)
 let reference
 if(c.id==='M03'||c.id==='M04'){
  const recipe=await call(request,'rdspec','/recipes','POST',{recipeCode:'R'+code,name:tag()+' REFERENCE '+c.id,category:'OTHER',origin:'NEW'},201),version=await call(request,'rdspec',`/recipes/${recipe.id}/versions`,'POST',{},201)
  const ingredient=c.id==='M03'?created.id:1;await call(request,'rdspec','/recipe-versions/'+version.id,'PUT',{servingSizeMl:200,steps:[{stepOrder:1,actionText:'Reference for inactive catalogue item',equipmentClass:c.id==='M04'?code:null,techniqueGate:'Kiểm tra',durationSeconds:10,ingredients:[{ingredientId:ingredient,quantity:5,unit:'g'}],dependsOn:[]}]});reference={recipeId:recipe.id,versionId:version.id}
 }
 await page.getByRole('button',{name:c.action,exact:true}).click();await submit(page,c.endpoint+'/'+created.id+'/deactivate',200);await page.reload();const persisted=await call(request,c.role,c.endpoint+'/'+created.id);expect(persisted.status).toBe(c.end);if(hasName)expect(persisted.name).toBe(changed);else expect(persisted.maxThreshold).toBe(25);await expect(page.getByRole('button',{name:c.action,exact:true})).toHaveCount(0)
 if(reference){const v=await call(request,'rdspec','/recipe-versions/'+reference.versionId);expect(c.id==='M03'?v.steps[0].ingredients[0].ingredientId:v.steps[0].equipmentClass).toBe(c.id==='M03'?created.id:code)}
 await call(request,'trainee',c.endpoint,'POST',{},403);const forbidden=await actors.page('trainee');await forbidden.goto(c.prefix+'/'+c.resource+'/'+created.id);await expect(forbidden).not.toHaveURL(new RegExp(c.prefix+'/'+c.resource+'/'+created.id+'$'))
 evidence(c.id,{status:'PASS_LIVE_UI',role:c.role,route:c.prefix+'/'+c.resource,prepared:c.id==='M06'?'Own active category created by API; no ready recipe referenced':reference?'Own draft SOP reference created by API after UI catalogue creation':'No business prerequisites',branches:['create/view/edit/deactivate through actual UI','invalid input blocks and preserves draft','F5 and GET persistence','wrong role URL and API403',...(reference?['SOP reference retained after soft deactivation']:[])],expected:'Own entity lifecycle and immutable reference identifiers retained',actual:'Form actions, rejected input and readback all matched',readback:{createdId:created.id,edited,persisted,reference}});await actors.close()
})
