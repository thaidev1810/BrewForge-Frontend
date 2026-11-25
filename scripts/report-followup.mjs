import fs from 'node:fs'
const state = JSON.parse(fs.readFileSync('e2e-private/followup-20261120.json', 'utf8'))
const observations = state.observations
// Explicit allowlist: never copy generated login credentials or browser storage.
const safe = {
  runId: state.runId,
  baseline: { backend: 'f76c8d0bf343fa86099a85ae1cde85ede329fd7c', frontend: 'a7802c766f8778b66144ad41f16dd7ffb5e98349', workingTree: 'FE changes uncommitted' },
  system: observations.system,
  resourceIds: state.ids,
  generatedUserId: state.learner?.id,
  regulations: observations.inForce,
  legacy: observations.legacyActions?.map(({ id, branchAuditId, createdAt, status, retrainingRequired, obligations }) => ({ id, branchAuditId, createdAt, status, retrainingRequired, obligations })),
  pilot: { readiness: observations.pilotReadiness, evaluationBeforeDecision: observations.pilotEvaluation, missingSales: observations.pilotMissing, certificateChecks: observations.pilotCertified, accountChecks: observations.pilotUserStates },
  cases: state.cases,
  classification: 'Case-level evidence; no viewport/request/wrapper totals represented as lifecycle totals. Isolated tests and regression logs documented separately.',
}
const text = JSON.stringify(safe, null, 2)
if (/TEST_ONLY.*password|accessToken|refreshToken|passwordHash|"password"|"username"|"fullName"/.test(text)) throw new Error('Sensitive field refused in public evidence')
fs.mkdirSync('ui-test-results/' + state.runId, { recursive: true })
fs.writeFileSync('ui-test-results/' + state.runId + '/results.json', text)
const failures = Object.values(state.cases).filter(row => row.status === 'FAIL_BE').length
console.log(`Wrote sanitized followup evidence; active FAIL_BE cases: ${failures}.`)
if (failures) process.exitCode = 1
