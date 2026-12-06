import { test, expect } from '@playwright/test'
import fs from 'node:fs'
import process from 'node:process'
import { Actors, api, call, dir, fill, submit } from './inventory54.helpers.js'
import type { InventoryView, PilotDto, RecipeVersionDto } from '../src/services/backend/contracts.js'

test('fresh ten-minute pilot uses actual qualified SOP, natural deadline and cohort-only rollout', async ({ browser, request }) => {
  test.skip(process.env.E2E_LOGIC_PILOT !== 'true', 'Explicit real-time isolated pilot')
  test.setTimeout(900_000)
  const manifest = JSON.parse(fs.readFileSync(dir + '/demo-manifest.json', 'utf8'))
  expect(manifest.api).toBe('http://localhost:5121')
  expect(api).toBe(manifest.api + '/api/v1')
  expect(manifest.database).toMatch(/^brewforge_test_[a-f0-9]{32}$/)
  expect(await (await request.get(api + '/system/info')).json()).toMatchObject({ ready: true, environment: 'Testing', database: { appliedScripts: 29 } })
  const qualification = JSON.parse(fs.readFileSync(dir + '/qualification-first-workshop-certificate.json', 'utf8'))
  const version = await call(request, 'rdspec', '/recipe-versions/' + manifest.workshopVersionId) as RecipeVersionDto
  expect(qualification.certificate.recipeVersionId).toBe(version.id)
  const state = await call(request, 'branchmgr', '/branch-inventory') as InventoryView
  // API prepares materials and machines only; teaching and learner certificates came from UI.
  for (const ingredientId of new Set(version.steps.flatMap(s => s.ingredients.map(i => i.ingredientId)))) {
    const ingredient = state.ingredients.find(i => i.id === ingredientId)!
    await call(request, 'branchmgr', '/branch-inventory/lots', 'POST', { ingredientId, lotCode: 'LOGIC-PILOT-' + ingredientId, quantity: 50000, unit: ingredient.unit, location: 'COUNTER', receivedOn: state.businessDate, expiresOn: '2026-12-30', commandKey: 'logic-pilot-' + ingredientId })
  }
  for (const equipmentClass of new Set(version.steps.map(s => s.equipmentClass).filter((s): s is string => !!s))) {
    if (!state.assets.some(a => a.equipmentClass === equipmentClass && a.status === 'WORKING')) await call(request, 'branchmgr', '/branch-inventory/assets', 'POST', { equipmentClass, assetCode: 'LOGIC-PILOT-' + equipmentClass, location: 'Quầy thử nghiệm' })
  }
  const checkpointFile = dir + '/pilot-checkpoint.json'
  const checkpoint: { pilotId?: number } = fs.existsSync(checkpointFile) ? JSON.parse(fs.readFileSync(checkpointFile, 'utf8')) : {}
  const actors = new Actors(browser)
  try {
    const rd = await actors.page('rdmanager'), bm = await actors.page('branchmgr')
    const otherBefore = await call(request, 'rdmanager', '/branch-launch-status?recipeId=' + version.recipeId)
    let pilot: PilotDto
    if (!checkpoint.pilotId) {
      await rd.goto('/rd-manager/pilots')
      await rd.getByRole('button', { name: 'Thêm mới', exact: true }).click()
      const dialog = rd.getByRole('dialog')
      await dialog.getByLabel('Chọn công thức để xem phiên bản').selectOption(String(version.recipeId))
      await dialog.getByRole('combobox', { name: 'Phiên bản SOP', exact: true }).selectOption(String(version.id))
      await fill(rd, { name: 'LOGIC_REVIEW actual ten minutes', demoTenMinutes: 'true', startDate: state.businessDate, endDate: state.businessDate, minCertifiedStaff: '1' })
      await dialog.getByRole('listbox', { name: 'Chi nhánh thử nghiệm', exact: true }).selectOption(['1'])
      await dialog.getByRole('button', { name: 'Thêm tiêu chí', exact: true }).click()
      await fill(rd, { 'criteria[0].type': 'ABSOLUTE', 'criteria[0].cupsPerDayPerBranch': '2' })
      pilot = await submit(rd, '/pilots', 201) as PilotDto
      checkpoint.pilotId = pilot.id
      fs.writeFileSync(checkpointFile, JSON.stringify(checkpoint))
    } else pilot = await call(request, 'rdmanager', '/pilots/' + checkpoint.pilotId)
    await rd.goto('/rd-manager/pilots/' + pilot.id)
    if (pilot.state === 'DRAFT') {
      await rd.getByRole('button', { name: 'Bắt đầu thử nghiệm', exact: true }).click()
      pilot = await submit(rd, `/pilots/${pilot.id}/start`) as PilotDto
    }
    expect(pilot.demoEndsAt).toBeTruthy()
    expect(Date.parse(pilot.demoEndsAt!) - Date.parse(pilot.demoStartedAt!)).toBe(600000)
    if (!(await call(request, 'rdmanager', '/branch-launch-status?recipeId=' + version.recipeId)).some((x: { branchId: number; status: string }) => x.branchId === 1 && x.status === 'LIVE')) {
      await rd.locator('#live-branch').selectOption('1')
      await rd.getByRole('button', { name: 'Mở bán', exact: true }).click()
      await submit(rd, `/pilots/${pilot.id}/branches/1/go-live`)
    }
    const sales = await call(request, 'branchmgr', '/sales?recipeId=' + version.recipeId)
    if (!sales.items.length) {
      await bm.goto('/store-manager/sales')
      await bm.getByRole('button', { name: 'Thêm mới', exact: true }).click()
      await fill(bm, { recipeId: String(version.recipeId), tradingDate: state.businessDate, cupsSold: '2' })
      await submit(bm, '/sales', 201)
    }
    if (Date.now() < Date.parse(pilot.demoEndsAt!)) await call(request, 'rdmanager', `/pilots/${pilot.id}/decision`, 'POST', { decision: 'ROLLOUT' }, 409)
    console.log('PILOT waiting for real deadline ' + pilot.demoEndsAt)
    while (Date.now() < Date.parse(pilot.demoEndsAt!) + 1000) await rd.waitForTimeout(Math.min(30000, Date.parse(pilot.demoEndsAt!) + 1000 - Date.now()))
    await rd.reload()
    await expect(rd.getByRole('region', { name: 'Pilot trình diễn' })).toContainText('Server đã xác nhận')
    const ended = await call(request, 'rdmanager', '/pilots/' + pilot.id) as PilotDto
    expect(ended.state).toBe('ENDED')
    if (!ended.decision) {
      await rd.getByRole('button', { name: 'Ghi quyết định', exact: true }).click()
      await fill(rd, { decision: 'ROLLOUT', note: 'Đạt tiêu chí với chứng chỉ thực từ UI; giới hạn cohort chi nhánh 1.' })
      await submit(rd, `/pilots/${pilot.id}/decision`)
    }
    await rd.reload()
    const final = await call(request, 'rdmanager', '/pilots/' + pilot.id) as PilotDto
    expect(final.decision?.decision).toBe('ROLLOUT')
    const otherAfter = await call(request, 'rdmanager', '/branch-launch-status?recipeId=' + version.recipeId)
    expect(otherAfter.filter((x: { branchId: number }) => x.branchId !== 1)).toEqual(otherBefore.filter((x: { branchId: number }) => x.branchId !== 1))
    fs.writeFileSync(dir + '/pilot-result.json', JSON.stringify({ status: 'PASS_LIVE_UI', pilotId: pilot.id, startedAt: pilot.demoStartedAt, endsAt: pilot.demoEndsAt, decision: final.decision, cohort: [1], otherBranchesUnchanged: true, realTime: true, F5: true }, null, 2))
  } finally { await actors.close() }
})
