// Local artifact reconciliation only. No network, credentials or business mutations.
import fs from 'node:fs'
const path = 'e2e-private/live-gaps-20261120.json'
const s = JSON.parse(fs.readFileSync(path, 'utf8'))
s.resources = [
  { type: 'Branch', id: s.ids.branch, source: 'reused confirmed demo branch', purpose: 'Directory paging and own pilot; no branch configuration changed' },
  ...s.users.map(u => ({ type: 'User', id: u.id, parentIds: { branchId: s.ids.branch }, source: 'new', purpose: 'Minimum directory total21; prefix-only technical accounts' })),
  ...[['Ingredient','BulkIngredient'],['Recipe','BulkRecipe'],['RecipeVersion','BulkVersion'],['Course','BulkCourse'],['Pilot','pilot'],['Sale','sale']].filter(([,key]) => s.ids[key]).map(([type,key]) => ({ type, id: s.ids[key], source: 'new', parentIds: { branchId: s.ids.branch, recipeId: s.ids.BulkRecipe, recipeVersionId: s.ids.BulkVersion }, purpose: 'Owned PRODUCT bulk/pilot test graph; baseline graph never mutated' })),
  ...Object.entries(s.ids).filter(([key]) => key.startsWith('pilotLearner')).map(([key,id]) => ({ type: 'Enrollment', id, parentIds: { courseId: s.ids.BulkCourse, userId: Number(key.slice('pilotLearner'.length)) }, source: 'new', purpose: 'Coverage preparation via API, independent assessor recording, no new INDUCTION' })),
]
for (const resource of s.resources) {
  if (resource.type === 'Ingredient' || resource.type === 'Recipe') resource.parentIds = {}
  if (resource.type === 'Version') resource.parentIds = { recipeId: s.ids.BulkRecipe }
  if (resource.type === 'Course') resource.parentIds = { recipeVersionId: s.ids.BulkVersion }
  if (resource.type === 'Enrollment') resource.parentIds = { courseId: s.ids.BulkCourse, userId: resource.id === s.ids.pilotLearner5 ? 5 : 29 }
  if (resource.type === 'Certificate') resource.parentIds = { enrollmentId: resource.id === s.ids.pilotCertificate5 ? s.ids.pilotLearner5 : s.ids.pilotLearner29, courseId: s.ids.BulkCourse }
}
s.execution = { concurrency: 1, newUsersLimit: 4, mode: 'Preflight by default; explicit E2E_ALLOW_BUSINESS_WRITES=true enables owned writes', uncertainWrites: 'No automatic retry. UNCERTAIN preparation stops; inspect manifest IDs and exact prefix lookup before reconciling a possibly committed POST. Saved IDs read back before continuing.', secrets: 'No passwords, tokens, auth headers or storage state in this manifest. New user passwords generated once and discarded.', cleanup: 'No automatic deletion. Administrator can review prefix/IDs and deactivate only these four accounts via Users.Update after demo approval; preserve certificates, pilot/launch/sales audit history. No DB cleanup.' }
const zoom = JSON.parse(fs.readFileSync('e2e-private/uiux-zoom.json', 'utf8'))
s.cases.D = { status: zoom.actualBrowser200Percent ? 'PASS_LIVE_UI' : 'NOT_RUN', expected: 'Browser-level200% with DPR doubled and viewport half; not CSS/viewport emulation', actual: zoom }
s.updatedAt = new Date().toISOString()
s.resources = [
  ...s.users.map(u => ({ type: 'User', id: u.id, parentIds: { branchId: s.ids.branch }, created: true, purpose: 'Minimal directory page2 and named bulk selection' })),
  ...Object.entries(s.ids).filter(([key]) => !['branch', 'selectedFirst', 'selectedSecond'].includes(key)).map(([key, id]) => ({ type: key.includes('Certificate') ? 'Certificate' : key.includes('Learner') ? 'Enrollment' : key.replace('Bulk', ''), id, created: true, parentIds: { branchId: s.ids.branch, recipeId: s.ids.BulkRecipe, recipeVersionId: s.ids.BulkVersion, courseId: s.ids.BulkCourse }, purpose: key.includes('Learner') || key.includes('Certificate') ? 'New PRODUCT-only enrollment/certification for pilot coverage; historical baseline untouched' : 'Owned bulk/pilot graph and current-day sales' })),
  { type: 'Branch', id: s.ids.branch, created: false, purpose: 'Confirmed local demo branch; no branch mutation' },
]
fs.writeFileSync(path, JSON.stringify(s, null, 2))
console.log(JSON.stringify({ runId: s.runId, ids: s.ids, newUsers: s.users.map(u=>u.id), statuses: Object.fromEntries(Object.entries(s.cases).map(([id,c])=>[id,c.status])) }, null, 2))
