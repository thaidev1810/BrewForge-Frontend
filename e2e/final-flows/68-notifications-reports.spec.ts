import { test, expect } from '@playwright/test'
import fs from 'node:fs'
import process from 'node:process'
import { execFileSync } from 'node:child_process'
import { Actors, api } from './harness.js'

test('RETEST actual inbox read persistence and scoped CSV XLSX exports through UI', async ({ browser }, info) => {
  test.skip(process.env.E2E_USE_ISOLATED_HOST !== 'true', 'Dedicated isolated database and technical records only')
  test.setTimeout(120_000)
  const s = JSON.parse(fs.readFileSync(process.env.E2E_PRODUCT_LEDGER!, 'utf8'))
  const prefix = process.env.E2E_OPERATIONS_PREFIX || 'operations'
  const actors = new Actors(browser, String(info.project.use.baseURL), process.env.E2E_PRODUCT_OPERATIONS)
  let stage = 'own notification'
  try {
    const learner = await actors.loginGenerated('pd' + s.runId.split('_').at(-1) + '_u0', process.env.E2E_NEW_TEST_PASSWORD!, '/trainer/dashboard')
    const inbox = await api(learner, 'Notifications.Inbox', {}, undefined, { unread: true, page: 1, size: 20 })
    expect(inbox.ok).toBe(true)
    const item = (inbox.data.items as { id: number; read: boolean }[])[0]; expect(item).toBeTruthy()
    const before = Number((await api(learner, 'Notifications.UnreadCount')).data.count)
    await learner.goto('/trainer/notifications')
    await learner.locator('article').filter({ has: learner.getByRole('button', { name: 'Đánh dấu đã đọc', exact: true }) }).first().getByRole('button', { name: 'Đánh dấu đã đọc', exact: true }).click()
    const reading = learner.waitForResponse(r => r.request().method() === 'POST' && new URL(r.url()).pathname.endsWith('/notifications/' + item.id + '/read'))
    await learner.getByRole('dialog').locator('button[type=submit]').click(); expect((await reading).status()).toBe(200)
    await learner.getByRole('dialog').locator('footer').getByRole('button', { name: 'Đóng', exact: true }).click(); await learner.reload()
    expect(Number((await api(learner, 'Notifications.UnreadCount')).data.count)).toBe(before - 1)
    const readback = await api(learner, 'Notifications.Inbox', {}, undefined, { page: 1, size: 100 })
    expect((readback.data.items as { id: number; read: boolean }[]).find(row => row.id === item.id)?.read).toBe(true)
    stage = 'scoped report exports'
    const auditor = await actors.login('QUALITY_AUDITOR')
    await auditor.goto('/quality-auditor/compliance')
    await auditor.locator('#filter-courseId').fill(String(s.ids.course)); await auditor.locator('#filter-branchId').fill(String(s.ids.branch))
    const exports: { format: string; bytes: number }[] = []
    for (const format of ['csv','xlsx']) {
      await auditor.locator('#filter-format').selectOption(format)
      await auditor.getByRole('button', { name: 'Áp dụng', exact: true }).click()
      const pending = auditor.waitForEvent('download')
      await auditor.getByRole('button', { name: 'Tải báo cáo', exact: true }).click()
      const download = await pending
      expect(await download.failure()).toBeNull()
      const file = 'e2e-private/' + prefix + '-compliance.' + format
      await download.saveAs(file)
      const bytes = fs.readFileSync(file); expect(bytes.length).toBeGreaterThan(50)
      if (format === 'csv') expect(bytes.toString('utf8')).toContain(s.runId)
      else {
        expect(bytes.subarray(0,2).toString()).toBe('PK')
        const result = execFileSync('python', ['-c', 'import zipfile,sys,xml.etree.ElementTree as ET,json; z=zipfile.ZipFile(sys.argv[1]); x=z.read("xl/worksheets/sheet1.xml").decode(); root=ET.fromstring(x); print(json.dumps({"scoped":sys.argv[2] in x,"rows":len(root.findall(".//{*}row"))}))', file, s.runId], { encoding: 'utf8' })
        const sheet = JSON.parse(result); expect(sheet.scoped).toBe(true); expect(sheet.rows).toBeGreaterThan(1)
      }
      exports.push({ format, bytes: bytes.length })
    }
    fs.writeFileSync('e2e-private/' + prefix + '-notifications-reports-20261125.json', JSON.stringify({ result: 'PASS_ISOLATED', execution: 'actual UI/HTTP/DB, no mocked report or notification', notificationId: item.id, unreadBefore: before, unreadAfter: before - 1, courseId: s.ids.course, branchId: s.ids.branch, exports, assertions: ['mark own notification read via UI', 'F5/readback and unread counter agree', 'CSV contains scoped technical course cohort', 'XLSX ZIP/XML contains actual scoped rows'], remaining: ['no external mail/push delivery', 'PDF not supported by current contract'] }, null, 2))
  } catch { throw new Error('Sanitized notification/report failure at ' + stage) }
  finally { await actors.close() }
})
