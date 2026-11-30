import { defineConfig } from '@playwright/test'
import fs from 'node:fs'
import path from 'node:path'
import process from 'node:process'
import base from './playwright.brand.config.js'

const root = process.env.BREWFORGE_UI_ARTIFACTS
const phase = process.env.FULL_UI_PHASE ?? 'review'
if (!root || !/^[a-z0-9-]+$/i.test(phase)) throw new Error('Explicit owned artifact directory and safe phase are required.')
const manifest = JSON.parse(fs.readFileSync(path.join(root, 'demo-manifest.json'), 'utf8'))
if (!/^brewforge_test_[a-f0-9]{32}$/.test(manifest.database)) throw new Error('A UUID test database is required.')
const api = new URL(process.env.E2E_API_BASE_URL ?? '')
if (api.hostname !== 'localhost' || !['5114', '5121'].includes(api.port)) throw new Error('Full review only uses dedicated test API5114/5121.')

export default defineConfig({
  ...base,
  outputDir: path.join(root, phase + '-results'),
  reporter: [['list'], ['json', { outputFile: path.join(root, phase + '-playwright.json') }]],
})
