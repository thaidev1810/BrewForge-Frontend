import { defineConfig } from '@playwright/test'
import base from './playwright.final-flows.config.js'

// Start Vite separately; tests never start the business backend.
export default defineConfig({ ...base, webServer: undefined, use: { ...base.use, headless: true, screenshot: 'off', video: 'off', trace: 'off' } })
