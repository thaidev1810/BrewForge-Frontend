import { defineConfig } from '@playwright/test'
import base from './playwright.config.js'
export default defineConfig({
  ...base, webServer: undefined,
  outputDir: 'test-results/brand-cream',
  use: { ...base.use, headless: true, screenshot: 'off', video: 'off', trace: 'off' },
})
