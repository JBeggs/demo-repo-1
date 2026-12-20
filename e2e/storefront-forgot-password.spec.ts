import { test, expect } from '@playwright/test';
import { copyFileSync } from 'fs';
import path from 'path';

const fixtureConfig = path.join(__dirname, 'fixtures', 'site-config.json');
const rootConfig = path.join(__dirname, '..', 'site-config.json');

test('(F1) forgot-password page requests reset via API', async ({ page }) => {
  copyFileSync(fixtureConfig, rootConfig);
  let resetStatus = 0;
  await page.route('**/auth/password-reset/request/', async (route) => {
    if (route.request().method() === 'POST') {
      resetStatus = 200;
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          message:
            'If an account exists for this email, password reset instructions were sent.',
        }),
      });
      return;
    }
    await route.continue();
  });
  await page.goto('/account/forgot-password');
  await page.locator('#forgot-password-email').fill('shopper@example.com');
  await page.getByRole('button', { name: /Send reset link/i }).click();
  await expect(page.getByRole('status')).toContainText(/password reset instructions/i);
  expect(resetStatus).toBe(200);
});
