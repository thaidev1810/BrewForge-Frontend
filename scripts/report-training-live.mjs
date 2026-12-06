import fs from 'node:fs'
import path from 'node:path'
import crypto from 'node:crypto'
import assert from 'node:assert/strict'
const state = JSON.parse(fs.readFileSync('e2e-private/training-20261118.json', 'utf8'))
const registry = JSON.parse(fs.readFileSync('e2e/fixtures/business-readiness.json', 'utf8'))
const observed = JSON.parse(fs.readFileSync('e2e-private/training-20261118-operations.json', 'utf8'))
const response = await fetch('http://localhost:5113/openapi/v1.json')
assert.equal(response.status, 200)
const openapi = await response.json()
const normalizePath = value => value.replace(/\{\*{0,2}(\w+)(?::[^}]+)?\}/g, '{$1}')
const runtime = new Set(Object.entries(openapi.paths).flatMap(([url, methods]) => Object.keys(methods).filter(method => ['get','post','put','patch','delete'].includes(method)).map(method => method.toUpperCase() + ' ' + normalizePath(url))))
const source = new Set(Object.values(registry.endpoints).map(e => e.method + ' ' + normalizePath(e.path)))
assert.deepEqual([...source].sort(), [...runtime].sort(), 'Runtime method/path differs from current source registry')
const cases = Object.entries(state.cases).filter(([, r]) => r.assertion || r.closeStatus || r.observedDate)
const proof = {
  'Assignments.Assign': 'BULK-THREE/BULK-DEDUP-F5/BULK-WHOLE-BRANCH-SKIP/BULK-INACTIVE-WRONG-BRANCH',
  'Assignments.List': 'BULK-DEDUP-F5', 'UserLookup.Lookup': 'BULK-THREE/BULK-WHOLE-BRANCH-SKIP',
  'Courses.EligibleTrainers': 'TRAINER-EXACT-SOP-ELIGIBILITY',
  'Lessons.Update': 'LESSON-VIDEO-SAVED/MEDIA-NEGATIVES',
  'Lessons.AddMedia': 'MEDIA-NEGATIVES (negative WebM only; image upload not rerun)',
  'Enrollments.Get': 'TRAINER-CERT-INDUCTION/TRAINER-CERT-PRODUCT',
  'Enrollments.Mine': 'TRAINER-CERT-PRODUCT', 'Enrollments.Modules': 'TRAINER-VIDEO-NO-AUTO-COMPLETE',
  'Enrollments.CompleteLesson': 'TRAINER-CERT-PRODUCT', 'Enrollments.Quiz': 'TRAINER-CERT-PRODUCT',
  'Enrollments.AttemptQuiz': 'TRAINER-CERT-PRODUCT', 'Enrollments.QuizAttempts': 'TRAINER-CERT-PRODUCT',
  'Enrollments.UploadPracticalVideo': 'TRAINER-CERT-PRODUCT (independent B + self denial)',
  'Enrollments.EvaluatePractical': 'TRAINER-CERT-PRODUCT (independent B + self denial)',
  'Certificates.Mine': 'TRAINER-CERT-PRODUCT', 'TrainingClasses.AddSession': 'TRAINER-BOUND-SESSION',
  'TrainingClasses.Get': 'TRAINER-BOUND-SESSION', 'Pilots.Get': 'PILOT-CURRENT',
  'Pilots.Evaluation': 'PILOT-CURRENT; positive decision BLOCKED_DATA',
  'CorrectiveActions.Close': 'FRESH-G19', 'CorrectiveActions.AssignRetraining': 'FRESH-G19 (dedup observed; obligation FAIL)',
}
const lines = ['# Training live coverage — 18/11/2026', '', 'Run TRAINING_20261118. Operation status applies only to the named variants. Observed HTTP is not complete acceptance. Old run counts are excluded.', '',
  'Final combined Playwright run: **17 wrappers, 16 PASS, 1 FAIL (fresh G-19), exit1**. Additional file33 mixed-outcome wrapper PASS; file32 unreachable-video retest PASS (same wrapper, not added twice). Across these selected runs: **18 unique wrappers, 17 PASS, 1 FAIL**. File26 initial captures and file28 technical diagnostic are separate, not extra business workflows. Eight role/viewport wrappers are not eight complete business lifecycles.', '',
  '## Named current cases', '', '| Case | Status | Assertion/evidence |', '| --- | --- | --- |']
const cell = x => String(x ?? '').replaceAll('|', '/').replaceAll('\n', ' ')
for (const [id, row] of cases) lines.push(`| ${id} | ${row.status} | ${cell(row.assertion ?? JSON.stringify(row))} |`)
lines.push('', 'The ignored checkpoint also retains two obsolete harness diagnostics (`failure`, `trainerFailure`). These were resolved by the final run: duplicate confirmation and quiz render timing. They are not silently counted as current business FAIL/PASS. Fresh G-19 stays FAIL.', '',
  '## Main and auxiliary workflow inventory', '', '| Capability | Current-round status | Scope / untested variants |', '| --- | --- | --- |',
  '| Auth/login/me/F5/deep link/wrong-role/logout | PASS_LIVE_UI | File13 eight roles; actual refresh failures/races PASS_ISOLATED in session suite, not live fault injection |',
  '| Users/branch/catalog | PASS_LIVE_API | Owned account/branch create, inactive negative and directory; full catalog CRUD/settings changes NOT_RUN this round |',
  '| SOP draft/validate/review/release/copy/rollback/version | NOT_RUN | Reused verified released SOP15; no new SOP mutation needed for training focus |',
  '| Course authoring/quiz/review | PASS_LIVE_API | New INDUCTION authoring/submit/RD approval API_SETUP; URL save LIVE_UI; return/rebuild/question bank NOT_RUN |',
  '| Named/whole-branch bulk | PASS_LIVE_UI | Three names, search preservation, duplicate, inactive/wrong branch, explicit branch skip; server paging exercised by isolated browser74, live page-turn stress NOT_RUN |',
  '| Learning path | PASS_LIVE_API | Actual prerequisite graph read; assign-open mutation NOT_RUN; not equivalent to single-course bulk |',
  '| Class/session | PASS_LIVE_API | Exact-SOP eligible A + session persisted, uncertified B denied; class open/attendance/cancel/close NOT_RUN this round |',
  '| Quiz | PASS_LIVE_UI | Trainer own quiz; two early driver attempts scored0, third passed; intentional fail/retake/lock/reset/close workflow NOT_RUN this round |',
  '| Practical/current cycle/certificate | PASS_LIVE_API | Independent B upload/evaluation + self403 + VALID exact SOP. Protected media LIVE_UI via08. New scheduling/reschedule/cancel NOT_RUN |',
  '| Coverage/pilot/readiness/go-live/withdraw/decision | PASS_LIVE_API | Read current ENDED/evaluation/coverage; positive final decision BLOCKED_DATA; fresh go-live/withdraw NOT_RUN |',
  '| Sales/POS CSV/XLSX/partial/replay/conflict | NOT_RUN | Read retained11cups only; no new import replay or overwrite this round |',
  '| Audit/corrective/retraining | FAIL | Fresh audit7/action5 closed from pre-action pass: G-19. Evidence upload/valid retraining-close happy NOT_RUN this round |',
  '| Impact empty/commit/replay/stale | NOT_RUN | No new impact write; avoid invalidating training source just to broaden count |',
  '| Reports/export/inbox/account/push/stock | NOT_RUN | Selected dashboards/account/inbox metadata observed; not full behavior. No export, push subscription, LLM or stock writes |',
  '| Lesson media | PASS_LIVE_UI | URL save/read/play/pause/seek; generated/wrong-role/file-type negative PASS_LIVE_API. Lesson video upload BLOCKED_BE; RECERTIFICATION live/captions/codec matrix NOT_RUN |',
  '', '## All current source operations', '', `Source registry: ${Object.keys(registry.endpoints).length} operations. Complete acceptance is NOT_RUN unless a named case is linked below; even linked cases cover only the listed variants.`, '',
  '| Operation | Method/path | Roles | Body → response | Status / linked variants | Live HTTP observations only |', '| --- | --- | --- | --- | --- | --- |')
for (const [op, meta] of Object.entries(registry.endpoints)) {
  const status = op === 'CorrectiveActions.Close' ? 'FAIL' : proof[op] ? 'PASS_LIVE_API (listed variants)' : 'NOT_RUN (full acceptance)'
  lines.push(`| ${op} | ${meta.method} ${meta.path} | ${meta.roles.join(', ')} | ${meta.body ?? (meta.upload ? 'multipart file' : '—')} → ${meta.response} | ${status}${proof[op] ? ': ' + proof[op] : '; outside focused acceptance, see workflow inventory'} | ${observed[op]?.statuses?.join(', ') ?? '—'} |`)
}
lines.push('', '## Route/action source inventory', '', 'Resources below are read from the current generated fixture. Actual authorization is endpoint policy; route presence is not a pass.', '', '| Resource | List/detail/create/update/actions |', '| --- | --- |')
for (const resource of registry.resources) lines.push(`| ${resource.key} | ${[resource.list,resource.detail,resource.create,resource.update,...(resource.actions ?? []).map(a=>a.operation)].filter(Boolean).join(', ')} |`)
for (const report of registry.reportPages) lines.push(`| report/${report.key} | ${report.operation}: NOT_RUN complete report/export acceptance |`)
function walk(folder) { return fs.existsSync(folder) ? fs.readdirSync(folder, { withFileTypes: true }).flatMap(e => e.isDirectory() ? walk(path.join(folder,e.name)) : [path.join(folder,e.name)]) : [] }
const artifacts = ['TRAINING_20261118','TRAINING_20261118_REGRESSION'].flatMap(run => walk(path.join('ui-test-results',run)))
const images = artifacts.filter(f => f.endsWith('.png'))
for (const name of images) assert(fs.readFileSync(name).subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10])), 'Invalid PNG')
for (const name of artifacts.filter(f => f.endsWith('.json'))) assert(!/eyJ[A-Za-z0-9_-]{15,}\.[A-Za-z0-9_-]{15,}\.[A-Za-z0-9_-]{10,}/.test(fs.readFileSync(name,'utf8')), 'Possible JWT in evidence metadata')
const index = images.map(name => ({ path: name.replaceAll('\\','/'), sha256: crypto.createHash('sha256').update(fs.readFileSync(name)).digest('hex') }))
fs.writeFileSync('e2e-private/training-20261118-evidence-index.json', JSON.stringify(index,null,2))
lines.push('', `Artifact verification: **${images.length} PNG** across current + final regression folders, PNG signature and metadata JWT pattern checked, SHA256 index ignored. This is not OCR or proof of no PII.`, '', 'See [full report](training-live-report-20261118.md) for source rules, before/after links, limitations and reproduction commands.')
fs.writeFileSync('docs/training-live-coverage-20261118.md', lines.join('\n')+'\n')
console.log(`Generated current coverage: ${Object.keys(registry.endpoints).length} operations; ${images.length} PNG verified; G-19 ${state.cases['FRESH-G19']?.status}`)
if (state.cases['FRESH-G19']?.status === 'FAIL') process.exitCode = 1
