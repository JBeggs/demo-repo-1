import { test, expect } from '@playwright/test';
import { copyFileSync } from 'fs';
import path from 'path';
import { loginAsOwner } from './helpers/auth';

const launched = path.join(__dirname, 'fixtures', 'site-config.json');
const unlaunched = path.join(__dirname, 'fixtures', 'site-config-unlaunched.json');
const rootConfig = path.join(__dirname, '..', 'site-config.json');

test.afterEach(() => {
  copyFileSync(launched, rootConfig);
});

test('annual toggle shows 10× monthly on Start plan', async ({ page }) => {
  copyFileSync(unlaunched, rootConfig);
  await page.goto('/');
  await page.getByRole('button', { name: /^English$/i }).click();
  await expect(page.getByTestId('onboarding-selectable-plans')).toBeVisible();
  await expect(page.getByTestId('onboarding-plan-card-start')).toContainText('R99');
  await page.getByTestId('plan-interval-annual').click();
  await expect(page.getByTestId('onboarding-plan-card-start')).toContainText('R990');
});

test('News plan card shows Beta label', async ({ page }) => {
  copyFileSync(unlaunched, rootConfig);
  await page.goto('/');
  await page.getByRole('button', { name: /^English$/i }).click();
  await expect(page.getByTestId('onboarding-plan-card-news')).toContainText('Beta');
});

test('plan cards do not mention PayFast', async ({ page }) => {
  copyFileSync(unlaunched, rootConfig);
  await page.goto('/');
  await page.getByRole('button', { name: /^English$/i }).click();
  await expect(page.getByTestId('onboarding-selectable-plans')).toBeVisible();
  await expect(page.getByText(/PayFast/i)).toHaveCount(0);
});

test('owner plan upgrade redirects via mocked plan-checkout', async ({ page }) => {
  copyFileSync(launched, rootConfig);
  await loginAsOwner(page, '/owner');
  await expect(page.getByTestId('owner-plan-upgrade-section')).toBeVisible({ timeout: 30_000 });
  await page.getByTestId('owner-upgrade-plan-start').click();
  await page.waitForURL(/billing_return=1/);
  await expect(page.getByTestId('owner-billing-return-pending')).toBeVisible();
  await expect(page.getByText(/Site plan — Start/i)).toBeVisible({ timeout: 30_000 });
});