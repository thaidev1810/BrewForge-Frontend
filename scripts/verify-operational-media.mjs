import fs from 'node:fs'
import { chromium } from '@playwright/test'

const bytes = [...fs.readFileSync('../backend/tests/BrewForge.Api.Tests/Fixtures/synthetic-practical.mp4')]
const browser = await chromium.launch({ headless: true })
try {
  const page = await browser.newPage()
  const result = await page.evaluate(async input => {
    const video = document.createElement('video')
    video.muted = true
    video.src = URL.createObjectURL(new Blob([new Uint8Array(input)], { type: 'video/mp4' }))
    document.body.append(video)
    await new Promise((resolve, reject) => { video.onloadeddata = resolve; video.onerror = () => reject(new Error('Saved MP4 cannot decode')) })
    await video.play(); video.pause()
    const seeked = new Promise(resolve => { video.onseeked = resolve })
    video.currentTime = .5; await seeked
    const result = { readyState: video.readyState, seek: video.currentTime, error: video.error?.code ?? null, bytes: input.length }
    URL.revokeObjectURL(video.src)
    return result
  }, bytes)
  if (result.readyState < 2 || result.seek < .49 || result.error) throw new Error('Saved MP4 playback failed')
  console.log(JSON.stringify({ syntheticFixturePlayback: 'PASS', ...result }))
} finally { await browser.close() }
