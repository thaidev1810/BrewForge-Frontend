import assert from 'node:assert/strict'
import { createServer } from 'vite'
const server=await createServer({server:{middlewareMode:true},appType:'custom'})
let checks=0
const check=(name,fn)=>{fn();checks++;console.log('PASS '+name)}
try {
  const {notificationRoute}=await server.ssrLoadModule('/src/services/notificationRoute.ts')
  const {ROLES}=await server.ssrLoadModule('/src/features/auth/authTypes.ts')
  const {canCall}=await server.ssrLoadModule('/src/services/backend/operations.ts')
  const {requiredField,fieldLimit,validateRequest}=await server.ssrLoadModule('/src/services/backend/validation.ts')
  const {issueMessage,errorMessage}=await server.ssrLoadModule('/src/services/errorPresentation.ts')
  for(const role of ROLES) {
    check(role+' references follow GET permissions and legacy safely falls back',()=>{
      assert.equal(notificationRoute({referenceType:null,referenceId:null},role),undefined)
      for(const id of [-1,0,1.5,NaN])assert.equal(notificationRoute({referenceType:'COURSE',referenceId:id},role),undefined)
      assert.equal(!!notificationRoute({referenceType:'COURSE',referenceId:7},role),canCall('Courses.Get',role))
      assert.equal(notificationRoute({referenceType:'https://evil.invalid',referenceId:7},role),undefined)
      assert.equal(notificationRoute({referenceType:'RECIPE_FEEDBACK',referenceId:7},role),undefined)
      assert.equal(notificationRoute({referenceType:'PRACTICAL_SCHEDULE',referenceId:7},role),undefined)
    })
  }
  check('own learning and manager review keep established route semantics',()=>{
    assert.equal(notificationRoute({referenceType:'ENROLLMENT',referenceId:7},'TRAINEE'),'/barista/learning/7')
    assert.equal(notificationRoute({referenceType:'ENROLLMENT',referenceId:7},'TRAINING_MANAGER'),'/training-manager/enrollments/7')
    assert.equal(notificationRoute({referenceType:'ENROLLMENT',referenceId:7},'RD_MANAGER'),undefined)
  })
  check('exemption requires nonblank reason with server limit 500',()=>{
    assert(requiredField('ExemptObligationRequest','reason'));assert.equal(fieldLimit('ExemptObligationRequest','reason'),500)
    assert(validateRequest('ExemptObligationRequest',{reason:'  '}).length)
    assert.equal(validateRequest('ExemptObligationRequest',{reason:'x'.repeat(500)}).length,0)
    assert(validateRequest('ExemptObligationRequest',{reason:'x'.repeat(501)}).length)
  })
  check('stable obligation reasons and stale impact are readable and distinct',()=>{
    for(const reason of ['NOT_ASSIGNED','NOT_PASSED','LEGACY_PENDING'])assert(!issueMessage('employee 12: '+reason,'employeeIds').includes(reason))
    assert.notEqual(errorMessage({rule:'IMPACT_STALE'}),errorMessage({rule:'IMPACT_ALREADY_COMMITTED'}))
    assert(!issueMessage('Certificate 11: NEWLY_AFFECTED','affected').includes('NEWLY_AFFECTED'))
  })
  console.log(`Completed ${checks} merge delta isolated checks.`)
} finally {await server.close()}
