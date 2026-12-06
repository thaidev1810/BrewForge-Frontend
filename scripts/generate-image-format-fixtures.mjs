import fs from 'node:fs'
import { chromium } from '@playwright/test'

const browser = await chromium.launch({ headless: true })
try {
  const page = await browser.newPage()
  const samples = await page.evaluate(async () => {
    const canvas = document.createElement('canvas'); canvas.width = 48; canvas.height = 32
    const context = canvas.getContext('2d'); context.fillStyle = '#205344'; context.fillRect(0,0,48,32)
    context.fillStyle = '#eee'; context.fillRect(8,8,16,16)
    const files = {
      jpg: canvas.toDataURL('image/jpeg').split(',')[1],
      webp: canvas.toDataURL('image/webp').split(',')[1],
      gif: 'R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7',
    }
    for (const [type, bytes] of Object.entries(files)) {
      const image = new Image(); image.src = `data:image/${type === 'jpg' ? 'jpeg' : type};base64,${bytes}`
      await image.decode()
      if (!image.naturalWidth || !image.naturalHeight) throw new Error('Synthetic image cannot decode')
    }
    return files
  })
  for (const [extension, bytes] of Object.entries(samples)) fs.writeFileSync('../backend/tests/BrewForge.Api.Tests/Fixtures/synthetic-audit.' + extension, Buffer.from(bytes, 'base64'))
  console.log('Generated and browser-decoded synthetic JPEG, WebP and GIF fixtures; no external requests.')
} finally { await browser.close() }
