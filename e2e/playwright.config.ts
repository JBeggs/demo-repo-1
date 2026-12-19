import { defineConfig, devices } from '@playwright/test';
import path from 'path';

export default defineConfig({
  testDir: path.join(__dirname),
  testMatch: '**/*.spec.ts',
  testIgnore: '**/real-backend-*.spec.ts',
  fullyParallel: false,
  workers: 1,
  timeout: 120_000,
  expect: { timeout: 30_000 },
  globalSetup: path.join(__dirname, 'global-setup.ts'),
  reporter: [['list']],
  use: {
    baseURL: 'http://127.0.0.1:3010',
    trace: 'retain-on-failure',
    // Wizard specs run as a returning visitor (first-visit walkthrough already dismissed).
    // e2e/onboarding-walkthrough.spec.ts opts out with an empty storage state.
    storageState: path.join(__dirname, 'fixtures', 'walkthrough-seen.storage.json'),
    screenshot: 'only-on-failure',
    ...devices['Desktop Chrome'],
  },
  webServer: [
    {
      command: `bash ${path.join(__dirname, 'start-server.sh')}`,
      url: 'http://127.0.0.1:3010',
      reuseExistingServer: false,
      timeout: 600_000,
      stdout: 'pipe',
      stderr: 'pipe',
    },
    {
      command: `bash ${path.join(__dirname, 'start-server-placeholders.sh')}`,
      url: 'http://127.0.0.1:3014',
      reuseExistingServer: false,
      timeout: 600_000,
      stdout: 'pipe',
      stderr: 'pipe',
    },
  ],
  projects: [
    {
      name: 'placeholders',
      testMatch: '**/storefront-image-placeholders.spec.ts',
      use: {
        baseURL: 'http://127.0.0.1:3014',
        ...devices['Desktop Chrome'],
      },
    },
    {
      name: 'chromium',
      testIgnore: ['**/real-backend-*.spec.ts', '**/storefront-image-placeholders.spec.ts'],
      use: { ...devices['Desktop Chrome'] },
    },
  ],
});