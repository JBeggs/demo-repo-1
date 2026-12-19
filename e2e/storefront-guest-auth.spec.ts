import { test, expect } from '@playwright/test';
import { copyFileSync } from 'fs';
import path from 'path';

const fixtureConfig = path.join(__dirname, 'fixtures', 'site-config.json');
const rootConfig = path.join(__dirname, '..', 'site-config.json');

function restoreLaunchedFixture() {
  copyFileSync(fixtureConfig, rootConfig);
}

test.describe('storefront guest header auth', () => {
  test('(G1) exactly one Sign in link at 320px', async ({ page }) => {
    restoreLaunchedFixture();
    await page.setViewportSize({ width: 320, height: 800 });
    await page.goto('/');
    await page.getByRole('button', { name: /Open menu/i }).click();
    const signIn = page.getByRole('link', { name: 'Sign in', exact: true });
    await expect(signIn).toHaveCount(1);
    await expect(page.getByRole('link', { name: 'Sign up', exact: true })).toHaveCount(1);
  });

  test('(G2) exactly one Sign in link at 1280px', async ({ page }) => {
    restoreLaunchedFixture();
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.goto('/');
    await expect(page.getByRole('link', { name: 'Sign in', exact: true })).toHaveCount(1);
    await expect(page.getByRole('link', { name: 'Sign up', exact: true })).toHaveCount(1);
  });
});