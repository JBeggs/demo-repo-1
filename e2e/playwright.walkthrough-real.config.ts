import { defineConfig, devices } from '@playwright/test';
import path from 'path';

/**
 * First-visit walkthrough against a production build talking to the real 3pillars backend
 * (NEXT_PUBLIC_API_URL from e2e/start-server-real-backend.sh). No mock API.
 */
process.env.WALKTHROUGH_LAUNCHED_FIXTURE ||= 'site-config-real-backend-company.json';

export default defineConfig({
  testDir: path.join(__dirname),
  testMatch: '**/onboarding-walkthrough.spec.ts',
  fullyParallel: false,
  workers: 1,
  timeout: 180_000,
  expect: { timeout: 30_000 },
  reporter: [['list']],
  use: {
    baseURL: 'http://127.0.0.1:3012',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    ...devices['Desktop Chrome'],
  },
  webServer: {
    command: `PORT=3012 E2E_SITE_CONFIG_FIXTURE=e2e/fixtures/site-config-unlaunched.json bash ${path.join(__dirname, 'start-server-real-backend.sh')}`,
    url: 'http://127.0.0.1:3012',
    reuseExistingServer: false,
    timeout: 900_000,
    stdout: 'pipe',
    stderr: 'pipe',
  },
});
