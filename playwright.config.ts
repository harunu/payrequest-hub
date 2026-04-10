import { defineConfig } from '@playwright/test'

export default defineConfig({
  testDir: './e2e',
  use: {
    baseURL: process.env.PLAYWRIGHT_BASE_URL ?? 'http://localhost:5173',
    video: 'on',
    screenshot: 'only-on-failure',
  },
  outputDir: './e2e/videos',
  projects: [{ name: 'chromium', use: { browserName: 'chromium' } }],
})
