import { defineConfig, devices } from '@playwright/test'

const ci = Boolean(process.env.CI)

export default defineConfig({
  testDir: './tests/e2e',
  timeout: 30_000,
  expect: { timeout: 5_000 },
  fullyParallel: true,
  retries: ci ? 1 : 0,
  reporter: ci ? [['github'], ['html']] : [['list']],
  use: {
    baseURL: 'http://127.0.0.1:4173/verifykit/',
    trace: 'retain-on-failure',
    actionTimeout: 5_000,
  },
  projects: ci
    ? [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }]
    : [
        { name: 'chromium', use: { ...devices['Desktop Chrome'] } },
        { name: 'firefox', use: { ...devices['Desktop Firefox'] } },
        { name: 'webkit', use: { ...devices['Desktop Safari'] } },
      ],
  webServer: {
    command: 'pnpm --filter @verifykit/host preview',
    port: 4173,
    reuseExistingServer: !ci,
    timeout: 60_000,
  },
})
