import { defineConfig, devices } from '@playwright/test';
import path from 'path';

const isCI = !!process.env.CI;
const ownerBaseURL = process.env.PLAYWRIGHT_BASE_URL?.trim() || 'http://127.0.0.1:3012';

const webServer = process.env.PLAYWRIGHT_BASE_URL?.trim()
  ? undefined
  : [
      {
        command: `bash ${path.join(__dirname, 'start-server-real-backend.sh')}`,
        url: 'http://127.0.0.1:3011',
        reuseExistingServer: !isCI,
        timeout: 600_000,
        env: { PORT: '3011' },
      },
      {
        command: `bash ${path.join(__dirname, 'start-server-real-backend.sh')}`,
        url: 'http://127.0.0.1:3012',
        reuseExistingServer: !isCI,
        timeout: 600_000,
        env: {
          PORT: '3012',
          E2E_SITE_CONFIG_FIXTURE: 'e2e/fixtures/site-config-real-backend-company.json',
        },
      },
    ];

export default defineConfig({
  testDir: path.join(__dirname),
  fullyParallel: false,
  workers: 1,
  timeout: 180_000,
  expect: { timeout: 60_000 },
  projects: [
    {
      name: 'smoke',
      testMatch: 'real-backend-smoke.spec.ts',
      timeout: 120_000,
      use: {
        baseURL: 'http://127.0.0.1:3011',
        ...devices['Desktop Chrome'],
      },
    },
    {
      name: 'owner',
      testMatch: 'real-backend-owner-flows.spec.ts',
      use: {
        baseURL: ownerBaseURL,
        trace: 'retain-on-failure',
        ...devices['Desktop Chrome'],
      },
    },
  ],
  webServer,
});