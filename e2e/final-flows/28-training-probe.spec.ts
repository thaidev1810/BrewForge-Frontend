import { test } from '@playwright/test'
import fs from 'node:fs'
import { Actors, api } from './harness.js'
test('TRAINING read-only diagnostics', async ({ browser }, info) => {
  const actors = new Actors(browser, String(info.project.use.baseURL), 'e2e-private/training-20261118-operations.json')
  try {
    const page = await actors.login('TRAINER')
    const s = JSON.parse(fs.readFileSync('e2e-private/training-20261118.json', 'utf8'))
    for (const op of ['Enrollments.Get', 'Enrollments.QuizAttempts', 'Enrollments.Eligibility'] as const) {
      const result = await api(page, op, { id: s.ids.trainer_INDUCTION })
      const data = Array.isArray(result.data) ? result.data.map((a: { score: number; passed: boolean; attemptNo: number }) => ({ score: a.score, passed: a.passed, attemptNo: a.attemptNo })) : Object.fromEntries(Object.entries(result.data).filter(([k]) => ['id', 'state', 'eligible', 'progressPercent', 'courseId', 'userId', 'missing'].includes(k)))
      console.log(op, result.status, JSON.stringify(data))
    }
  } finally { await actors.close() }
})
