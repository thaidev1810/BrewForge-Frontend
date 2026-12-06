import fs from 'node:fs'
import path from 'node:path'
import { chromium } from '@playwright/test'

// Synthetic geometric recording, no people or external requests. This is a test
// file, never evidence of real-world skills. Also verifies playback before saving.
const browser = await chromium.launch({ headless: true })
try {
  const page = await browser.newPage()
  const media = await page.evaluate(async () => {
    const canvas = document.createElement('canvas'); canvas.width = 320; canvas.height = 180
    const context = canvas.getContext('2d')
    const draw = n => { context.fillStyle = '#182a20'; context.fillRect(0,0,320,180); context.fillStyle = '#eeeecc'; context.fillRect(20 + n % 180,40,50,50); context.fillText('SYNTHETIC TECHNICAL TEST',20,150) }
    draw(0)
    const png = canvas.toDataURL('image/png').split(',')[1]
    const mime = 'video/mp4'
    if (!MediaRecorder.isTypeSupported(mime)) throw new Error('MP4 encoder unavailable')
    const stream = canvas.captureStream(12), chunks = []
    const recorder = new MediaRecorder(stream, { mimeType: mime })
    const finished = new Promise(resolve => { recorder.ondataavailable = e => chunks.push(e.data); recorder.onstop = resolve })
    recorder.start()
    for (let frame = 0; frame < 30; frame++) { draw(frame * 5); await new Promise(resolve => setTimeout(resolve,84)) }
    recorder.stop(); await finished; stream.getTracks().forEach(track => track.stop())
    const blob = new Blob(chunks, { type: mime }), url = URL.createObjectURL(blob)
    const video = document.createElement('video'); video.src = url; video.muted = true; document.body.append(video)
    await new Promise((resolve,reject) => { video.onloadeddata = resolve; video.onerror = () => reject(new Error('Generated recording cannot load')) })
    await video.play(); video.pause(); video.currentTime = .5
    await new Promise(resolve => { video.onseeked = resolve })
    const seek = video.currentTime; URL.revokeObjectURL(url)
    return { bytes: Array.from(new Uint8Array(await blob.arrayBuffer())), png, seek }
  })
  const folder = path.resolve('../backend/tests/BrewForge.Api.Tests/Fixtures')
  fs.mkdirSync(folder, { recursive: true })
  fs.writeFileSync(path.join(folder,'synthetic-practical.mp4'), Buffer.from(media.bytes))
  fs.writeFileSync(path.join(folder,'synthetic-audit.png'), Buffer.from(media.png,'base64'))
  console.log(JSON.stringify({ synthetic: true, mp4Bytes: media.bytes.length, playback: true, seek: media.seek }))
} finally { await browser.close() }
