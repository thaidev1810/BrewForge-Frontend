import { test, expect } from '@playwright/test'
import fs from 'node:fs'
import process from 'node:process'
import { Actors, api, call, dir, submit } from './inventory54.helpers.js'

test('new owned pilot demo waits ten real minutes before persisted rollout', async ({ browser, request }) => {
  test.skip(process.env.BREWFORGE_BRAND_PILOT !== 'true', 'Explicit ten-minute isolated pilot only')
  test.setTimeout(900_000)
  const fixture = JSON.parse(fs.readFileSync(dir + '/new-product-allocated.json', 'utf8'))
  expect(await call(request, 'rdmanager', '/pilots/capabilities')).toEqual({ demoTenMinutes: true, durationMinutes: 10 })
  const info = await (await request.get(api + '/system/info')).json()
  expect(info).toMatchObject({ ready: true, environment: 'Testing' })
  const actors = new Actors(browser), rd = await actors.page('rdmanager'), bm = await actors.page('branchmgr')
  const checkpoint = dir + '/brand-pilot-checkpoint.json'
  let pilot
  if (fs.existsSync(checkpoint)) {
    pilot = await call(request, 'rdmanager', '/pilots/' + JSON.parse(fs.readFileSync(checkpoint, 'utf8')).id)
    expect(pilot.recipeVersionId).toBe(fixture.versionId)
    await rd.goto('/rd-manager/pilots/' + pilot.id)
  } else {
    await rd.goto('/rd-manager/pilots')
    await rd.getByRole('button', { name: 'Thêm mới', exact: true }).click()
    const d = rd.getByRole('dialog')
    await d.getByLabel('Chọn công thức để xem phiên bản').selectOption(String(fixture.recipeId))
    await d.getByRole('combobox', { name: 'Phiên bản SOP', exact: true }).selectOption(String(fixture.versionId))
    await d.locator('#name').fill('BRAND_CREAM_20261128 real demo')
    await d.locator('#demoTenMinutes').selectOption('true')
    const date = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Bangkok' }).format(new Date())
    await d.locator('#startDate').fill(date)
    await d.locator('#endDate').fill(date)
    await d.locator('#minCertifiedStaff').fill('1')
    await d.getByRole('listbox', { name: 'Chi nhánh thử nghiệm', exact: true }).selectOption(['1'])
    await d.getByRole('button', { name: 'Thêm tiêu chí', exact: true }).click()
    await d.locator('[id="criteria[0].type"]').selectOption('ABSOLUTE')
    await d.locator('[id="criteria[0].cupsPerDayPerBranch"]').fill('1')
    pilot = await submit(rd, '/pilots', 201)
    fs.writeFileSync(checkpoint, JSON.stringify({ id: pilot.id, recipeId: fixture.recipeId, versionId: fixture.versionId }))
    await rd.goto('/rd-manager/pilots/' + pilot.id)
  }
  if (pilot.state === 'DRAFT') {
    const ready = await call(request, 'rdmanager', `/pilots/${pilot.id}/readiness`)
    expect(ready.branches[0].coverageMet).toBe(true)
    await rd.getByRole('button', { name: 'Bắt đầu thử nghiệm', exact: true }).click()
    pilot = await submit(rd, `/pilots/${pilot.id}/start`)
  }
  expect(pilot.isDemo).toBe(true)
  const end = Date.parse(pilot.demoEndsAt)
  expect(end - Date.parse(pilot.demoStartedAt)).toBe(600_000)
  fs.writeFileSync(dir + '/brand-pilot-start.json', JSON.stringify({ id: pilot.id, startedAt: pilot.demoStartedAt, endsAt: pilot.demoEndsAt }))
  if (pilot.state === 'RUNNING') {
    await rd.reload()
    await expect(rd.getByRole('region', { name: 'Pilot trình diễn' }).locator('time')).toHaveAttribute('datetime', pilot.demoEndsAt)
    await expect(rd.getByRole('button', { name: 'Ghi quyết định', exact: true })).toHaveCount(0)
    await call(request, 'rdmanager', `/pilots/${pilot.id}/decision`, 'POST', { decision: 'ROLLOUT' }, 409)
    const launch = (await call(request, 'rdmanager', '/branch-launch-status?recipeId=' + fixture.recipeId)).find((l: { branchId: number }) => l.branchId === 1)
    if (launch?.status !== 'LIVE') {
      await rd.locator('#live-branch').selectOption('1')
      await rd.getByRole('button', { name: 'Mở bán', exact: true }).click()
      await submit(rd, `/pilots/${pilot.id}/branches/1/go-live`)
    }
    await bm.goto('/store-manager/branch-inventory')
    await expect(bm.getByTestId('serving-' + fixture.recipeId)).toContainText('Phục vụ được')
    const sales = await call(request, 'branchmgr', `/sales?recipeId=${fixture.recipeId}&from=${pilot.startDate}&to=${pilot.startDate}`)
    if (sales.total === 0) {
      await bm.goto('/store-manager/sales')
      await bm.getByRole('button', { name: 'Thêm mới', exact: true }).click()
      const d = bm.getByRole('dialog')
      await d.locator('[data-field=recipeId] select').selectOption(String(fixture.recipeId))
      await d.locator('#tradingDate').fill(pilot.startDate)
      await d.locator('#cupsSold').fill('1')
      await submit(bm, '/sales', 201)
    }
    expect(await call(request, 'rdmanager', `/pilots/${pilot.id}/evaluation`)).toMatchObject({ coverageComplete: true, overall: 'PASS' })
  }
  while (Date.now() < end + 500) {
    console.log('Brand pilot seconds remaining:', Math.ceil((end - Date.now()) / 1000))
    await new Promise(resolve => setTimeout(resolve, Math.min(30_000, Math.max(500, end + 500 - Date.now()))))
  }
  await rd.reload()
  const ended = await call(request, 'rdmanager', '/pilots/' + pilot.id)
  expect(ended.state).toBe('ENDED')
  if (!ended.decision) {
    await rd.getByRole('button', { name: 'Ghi quyết định', exact: true }).click()
    await rd.getByRole('dialog').locator('#decision').selectOption('ROLLOUT')
    await rd.getByRole('dialog').locator('#note').fill('Daily test total; ten real minutes elapsed, no host clock changes')
    await submit(rd, `/pilots/${pilot.id}/decision`)
  }
  await rd.reload()
  await expect(rd.getByRole('button', { name: 'Ghi quyết định', exact: true })).toHaveCount(0)
  const final = await call(request, 'rdmanager', '/pilots/' + pilot.id)
  expect(final.decision.decision).toBe('ROLLOUT')
  fs.writeFileSync(dir + '/brand-pilot-result.json', JSON.stringify({ result: 'PASS_LIVE_UI', pilotId: pilot.id, startedAt: pilot.demoStartedAt, endsAt: pilot.demoEndsAt, observedAt: new Date().toISOString(), recipeId: fixture.recipeId, versionId: fixture.versionId, branchId: 1, decision: final.decision.decision, scope: 'New one-branch pilot, real 600 seconds, live sale and rollout persisted. Daily ABSOLUTE total, not sales timestamped within ten minutes. Normal pilot2 and second branch untouched.' }, null, 2))
  await actors.close()
})
