import { test, expect } from '@playwright/test'
import fs from 'node:fs'
import crypto from 'node:crypto'
import process from 'node:process'
import { Actors, api } from './harness.js'
import { captureEvidence } from '../helpers/evidence.js'

test('TRAINING explicit whole owned branch, prerequisite skip, inactive and wrong-branch atomic refusal', async ({ browser }, info) => {
  test.skip(process.env.E2E_ALLOW_BUSINESS_WRITES !== 'true', 'Authorized local writes only')
  test.setTimeout(100_000)
  const file = 'e2e-private/training-20261118.json', s = JSON.parse(fs.readFileSync(file, 'utf8')), ids = s.ids
  const save = () => fs.writeFileSync(file, JSON.stringify(s, null, 2))
  const actors = new Actors(browser, String(info.project.use.baseURL), 'e2e-private/training-20261118-operations.json')
  let stage = 'owned branch setup'
  try {
    const admin = await actors.login('ADMIN'), tm = await actors.login('TRAINING_MANAGER')
    if (!ids.scopeBranch) { const b = await api(admin, 'Branches.Create', {}, { branchCode: 'TRAIN261118', name: 'TRAINING_20261118 isolated roster', address: 'Synthetic test' }); expect(b.ok).toBe(true); ids.scopeBranch = Number(b.data.id); save() }
    expect((await api(admin, 'Branches.Get', { id: ids.scopeBranch })).data.branchCode).toBe('TRAIN261118')
    for (const key of ['scopeActive', 'scopeInactive']) {
      const username = 'training261118_' + key.toLowerCase()
      if (!ids[key]) { const u = await api(admin, 'Users.Create', {}, { username, email: username + '@example.invalid', fullName: 'TRAINING_20261118 ' + key, password: 'T!' + crypto.randomBytes(18).toString('base64url') + '9a', role: 'TRAINEE', branchId: ids.scopeBranch }); expect(u.ok).toBe(true); ids[key] = Number(u.data.id); save() }
      const user = await api(admin, 'Users.Get', { id: ids[key] }); expect(user.data.username).toBe(username)
      if (key === 'scopeInactive' && user.data.status !== 'INACTIVE') expect((await api(admin, 'Users.Update', { id: ids[key] }, { username, email: user.data.email, fullName: user.data.fullName, role: 'TRAINEE', branchId: ids.scopeBranch, status: 'INACTIVE' })).ok).toBe(true)
    }
    const old = JSON.parse(fs.readFileSync('e2e-private/final-flows-manifest.json', 'utf8'))
    const before = await api(tm, 'Assignments.List', {}, undefined, { courseId: s.course, branchId: ids.scopeBranch, size: 100 })
    stage = 'named batch refusal'
    const inactive = await api(tm, 'Assignments.Assign', {}, { courseId: s.course, branchId: ids.scopeBranch, employeeIds: [ids.scopeActive, ids.scopeInactive], allTrainees: false }); expect(inactive.status).toBe(400)
    const wrong = await api(tm, 'Assignments.Assign', {}, { courseId: s.course, branchId: ids.scopeBranch, employeeIds: [ids.scopeActive, ids.user1], allTrainees: false }); expect(wrong.status).toBe(400)
    const after = await api(tm, 'Assignments.List', {}, undefined, { courseId: s.course, branchId: ids.scopeBranch, size: 100 }); expect(after.data.total).toBe(before.data.total)
    s.cases['BULK-INACTIVE-WRONG-BRANCH'] = { status: 'PASS_LIVE_API', assertion: 'Named batch with inactive or wrong-branch member400; eligible member gets no extra enrollment; count unchanged' }; save()
    stage = 'whole-branch explicit UI and prerequisite skip'
    await tm.goto('/training-manager/assignments'); await tm.getByRole('button', { name: 'Thêm mới', exact: true }).click()
    const dialog = tm.getByRole('dialog')
    await dialog.getByLabel('Khóa học', { exact: true }).selectOption(String(old.ids.course))
    await dialog.getByLabel('Chi nhánh', { exact: true }).selectOption(String(ids.scopeBranch))
    await tm.locator('#allTrainees').selectOption('true')
    stage = 'whole branch picker count'
    await expect(dialog.getByRole('checkbox')).toHaveCount(0)
    // Wait for the real active-trainee count used in the confirmation.
    await expect.poll(async () => (await api(tm, 'UserLookup.Lookup', {}, undefined, { branchId: ids.scopeBranch, role: 'TRAINEE', size: 1 })).data.total).toBe(1)
    let confirmed = false
    tm.once('dialog', async prompt => { confirmed = prompt.message().includes('1 học viên'); await prompt.accept() })
    const posted = tm.waitForResponse(r => r.request().method() === 'POST' && new URL(r.url()).pathname === '/api/v1/assignments')
    stage = 'whole branch submit'
    await dialog.locator('button[type=submit]').click()
    const response = await posted; stage = 'whole branch response ' + response.status() + ' confirmed=' + confirmed; expect(response.status()).toBe(201); expect(confirmed).toBe(true)
    const result = await response.json(); expect(result.enrollmentIds).toEqual([]); expect(result.skipped.map((r: { userId: number }) => r.userId)).toEqual([ids.scopeActive])
    await expect(dialog.getByText('Một số nhân viên chưa được giao.', { exact: false })).toBeVisible()
    await captureEvidence(tm, { runId: 'TRAINING_20261118', caseId: 'BULK-SKIPPED', role: 'TRAINING_MANAGER', routeTemplate: '/training-manager/assignments', scope: 'LIVE_UI', phase: 'retest', result: 'PASS', assertion: 'Explicit owned whole-branch PRODUCT assignment reports prerequisite skip, not blanket success', masks: ['table'] })
    const read = await api(tm, 'Assignments.List', {}, undefined, { courseId: old.ids.course, branchId: ids.scopeBranch, size: 100 }); expect((read.data.items as { userId: number }[]).filter(r => r.userId === ids.scopeActive)).toHaveLength(0)
    s.cases['BULK-WHOLE-BRANCH-SKIP'] = { status: 'PASS_LIVE_UI', assertion: 'Intentional whole own branch confirms active count1, excludes inactive, PRODUCT skips missing induction, no enrollment side effect' }; save()
    stage = 'whole-branch induction'
    const assigned = await api(tm, 'Assignments.Assign', {}, { courseId: s.course, branchId: ids.scopeBranch, allTrainees: true, employeeIds: [] }); expect(assigned.ok).toBe(true); expect((assigned.data.enrollmentIds as unknown[]).length + (assigned.data.alreadyEnrolled as unknown[]).length).toBe(1)
    const repeated = await api(tm, 'Assignments.Assign', {}, { courseId: s.course, branchId: ids.scopeBranch, allTrainees: true }); expect(repeated.data.enrollmentIds).toEqual([]); expect(repeated.data.alreadyEnrolled).toEqual([ids.scopeActive])
    s.cases['BULK-WHOLE-BRANCH-VALID'] = { status: 'PASS_LIVE_API', assertion: 'Owned branch INDUCTION result exactly one active learner; repeated call deduplicates and inactive remains excluded' }; save()
  } catch { throw new Error('Sanitized assignment scope failure at ' + stage) }
  finally { await actors.close() }
})
