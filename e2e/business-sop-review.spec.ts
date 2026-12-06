import { execFileSync } from 'node:child_process'
import { test, expect } from '@playwright/test'
import { call, login } from './inventory54.helpers.js'

test('BA-SOP-REJECT manager rejection reason reaches author through review history', async ({ browser, request }) => {
  const db = process.env.BA_TEST_DATABASE ?? ''
  if (!/^brewforge_test_[a-f0-9]{32}$/.test(db)) throw new Error('An isolated test database is required')
  // Read-only fixture discovery: use a seeded validated version in this new isolated DB.
  const raw = execFileSync('docker', ['exec', 'brewforge-codex-merge-20261206', 'psql', '-U', 'bfmerge', '-d', db, '-Atc', "select v.id from recipe_version v join recipe r on r.id=v.recipe_id where r.recipe_code='R09' and v.state='VALIDATED'"], { encoding: 'utf8' }).trim()
  const id = Number(raw)
  expect(Number.isSafeInteger(id) && id > 0).toBe(true)
  const before = await call(request, 'rdspec', `/recipe-versions/${id}`)
  const managerContext = await browser.newContext(), manager = await managerContext.newPage()
  await login(manager, 'rdmanager')
  await manager.goto(`/rd-manager/versions/${id}`)
  await manager.getByRole('button', { name: 'Duyệt từng bước', exact: true }).click()
  const dialog = manager.getByRole('dialog')
  await dialog.locator('[id="decisions[0].action"]').selectOption('REJECT')
  await dialog.locator('button[type=submit]').click()
  await expect(dialog.locator('[data-field="decisions[0].comment"]')).toContainText(/lý do/i)
  expect((await call(request, 'rdspec', `/recipe-versions/${id}`)).state).toBe('VALIDATED')
  const reason = 'Cần kiểm tra lại nhiệt độ ở bước đầu.'
  await dialog.locator('[id="decisions[0].comment"]').fill(reason)
  const response = manager.waitForResponse(r => r.url().endsWith(`/recipe-versions/${id}/review`) && r.request().method() === 'POST')
  await dialog.locator('button[type=submit]').click()
  expect((await response).status()).toBe(200)
  const history = await call(request, 'rdspec', `/recipe-versions/${id}/reviews`)
  expect(history[0].steps[0].comment).toBe(reason)
  expect(history[0].steps[0].stepText).toBe(before.steps[0].actionText)
  const authorContext = await browser.newContext(), author = await authorContext.newPage()
  await login(author, 'rdspec')
  await author.goto(`/rd-specialist/versions/${id}`)
  await author.getByRole('tab', { name: 'Lịch sử duyệt' }).click()
  await expect(author.getByText(reason, { exact: true }).last()).toBeVisible()
  await author.reload()
  await author.getByRole('tab', { name: 'Lịch sử duyệt' }).click()
  await expect(author.getByText(reason, { exact: true }).last()).toBeVisible()
  await author.getByText(reason, { exact: true }).last().screenshot({ path: test.info().outputPath('review-reason.png') })
  await authorContext.close(); await managerContext.close()
})
