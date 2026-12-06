import { execFileSync } from 'node:child_process'
import { test, expect } from '@playwright/test'
import { call, login } from './inventory54.helpers.js'

test('BA-COURSE-LEGACY displays missing historical reason after reload', async ({ browser, request }) => {
  const database = process.env.BA_TEST_DATABASE ?? ''
  if (!/^brewforge_test_[a-f0-9]{32}$/.test(database)) throw new Error('An isolated test database is required')
  const course = await call(request, 'trainer', '/courses', 'POST', { courseType: 'INDUCTION', title: 'BA legacy reason fixture' }, 201)
  const id = Number(course.id)
  if (!Number.isSafeInteger(id) || id < 1) throw new Error('Invalid fixture course ID')
  // Fixture setup: simulate a legacy append-only audit entry without a comment.
  const sql = `INSERT INTO audit_log (user_id, entity_type, entity_id, action, payload_json) VALUES (NULL, 'Course', ${id}, 'RETURN', '{}')`
  execFileSync('docker', ['exec', 'brewforge-codex-merge-20261206', 'psql', '-U', 'bfmerge', '-d', database, '-v', 'ON_ERROR_STOP=1', '-c', sql], { stdio: 'pipe' })
  const context = await browser.newContext(), page = await context.newPage()
  await login(page, 'trainer')
  await page.goto(`/trainer/courses/${id}`)
  await page.getByRole('tab', { name: 'Tổng quan', exact: true }).click()
  await expect(page.getByText('Không có lý do trong lịch sử.', { exact: true })).toBeVisible()
  await page.reload()
  await page.getByRole('tab', { name: 'Tổng quan', exact: true }).click()
  await expect(page.getByText('Không có lý do trong lịch sử.', { exact: true })).toBeVisible()
  await page.locator('section').filter({ has: page.getByRole('heading', { name: 'Lịch sử trả lại biên soạn' }) }).screenshot({ path: test.info().outputPath('missing-reason.png') })
  await context.close()
})
