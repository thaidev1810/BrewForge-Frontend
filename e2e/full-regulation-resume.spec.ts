import { test, expect } from '@playwright/test'
import fs from 'node:fs'
import process from 'node:process'
import { Actors, api, call, close, dir, tag } from './inventory54.helpers.js'

test('resume the owned regulation snapshot case at rejected edit and immediate Escape', async ({ browser, request }) => {
  test.skip(process.env.E2E_FULL_UI !== 'true', 'Only the current fresh full-run policy fixture')
  const people = await call(request, 'admin', '/users?q=' + encodeURIComponent(tag() + ' POLICY') + '&size=100')
  expect(people.items).toHaveLength(1)
  const person = people.items[0], mine = await call(request, person.username, '/me/enrollments')
  const records = Array.isArray(mine) ? mine : mine.items
  const candidates = []
  for (const enrollment of records) {
    const course = await call(request, 'trainer', '/courses/' + enrollment.courseId)
    if (course.courseType === 'RECERTIFICATION') candidates.push(enrollment)
  }
  expect(candidates).toHaveLength(1)
  const enrollment = await call(request, person.username, '/enrollments/' + candidates[0].id)
  const gate = await call(request, person.username, `/enrollments/${enrollment.id}/eligibility`)
  expect(gate.retakesLeft).toBe(4)
  const rules = await call(request, 'trainingmgr', '/training-regulations'), rule = rules.find((r: { id: number }) => r.id === gate.regulationId)
  expect(rule).toMatchObject({ courseType: 'RECERTIFICATION', dueDays: 3, maxRetakes: 4, prerequisiteType: null, mandatoryForRole: null })
  expect(enrollment.dueDate).toBe(new Date(Date.parse(enrollment.enrolledAt) + 3 * 86400000).toISOString().slice(0, 10))
  const actors = new Actors(browser), tm = await actors.page('trainingmgr'), learner = await actors.page(person.username)
  await learner.goto('/trainer/learning/' + enrollment.id)
  await expect(learner.getByText(/4 lần thi lại còn/)).toBeVisible()
  await tm.goto('/training-manager/regulations')
  await tm.locator(`[data-record-id="${rule.id}"]`).getByRole('button').click()
  await tm.getByRole('button', { name: 'Chỉnh sửa', exact: true }).click()
  const d = tm.getByRole('dialog')
  await d.locator('#maxRetakes').fill('9')
  const pending = tm.waitForResponse(r => r.url() === api + '/training-regulations/' + rule.id && r.request().method() === 'PUT')
  await d.locator('button[type=submit]').click()
  expect((await pending).status()).toBe(409)
  await expect(d.getByRole('alert').first()).toBeVisible()
  await close(tm)
  await call(request, 'trainee', '/training-regulations', 'POST', {}, 403)
  expect((await call(request, person.username, `/enrollments/${enrollment.id}/eligibility`)).retakesLeft).toBe(4)
  fs.writeFileSync(dir + '/case-T04.json', JSON.stringify({ status: 'PASS_LIVE_UI', source: 'Fresh T04 initial invocation completed create/edit/prerequisite409/removal/assignment/snapshot/in-flight409, then failed closing its last dialog. This invocation resumes that same owned rule and learner after the keyboard-state fix.', readback: { regulationId: rule.id, enrollmentId: enrollment.id, courseId: enrollment.courseId, retakesLeft: 4, dueDays: 3, rejectedEditStatus: 409, wrongRoleStatus: 403 }, closeAfterError: 'PASS' }, null, 2))
  await actors.close()
})
