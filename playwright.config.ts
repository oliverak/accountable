import { defineConfig } from '@playwright/test'

const API_PORT = 8001
const WEB_PORT = 5174
const TEST_ENV = {
  ACCOUNTABLE_DB: 'data/test.db',
  ACCOUNTABLE_TODAY: '2026-12-05',
  ACCOUNTABLE_API_PORT: String(API_PORT),
  ACCOUNTABLE_WEB_PORT: String(WEB_PORT),
}

export default defineConfig({
  testDir: 'e2e',
  fullyParallel: false,
  workers: 1,
  forbidOnly: !!process.env.CI,
  // CI also writes an HTML report, uploaded when the run fails.
  reporter: process.env.CI ? [['list'], ['html', { open: 'never' }]] : 'list',
  use: {
    baseURL: `http://localhost:${WEB_PORT}`,
    channel: 'chrome',
    trace: 'retain-on-failure',
  },
  webServer: [
    {
      command: `uv run uvicorn accountable.main:app --port ${API_PORT}`,
      url: `http://127.0.0.1:${API_PORT}/api/health`,
      env: TEST_ENV,
      reuseExistingServer: false,
      timeout: 60_000,
    },
    {
      // --bypass-lock lets the tests run while `npm run dev` is open.
      command: 'npm run dev --workspace frontend -- --bypass-lock',
      url: `http://localhost:${WEB_PORT}`,
      env: TEST_ENV,
      reuseExistingServer: false,
      timeout: 60_000,
    },
  ],
})
