import { test, expect } from '@playwright/test';
import { copyFileSync } from 'fs';
import path from 'path';
import { loginAsOwner } from './helpers/auth';

const fixtureConfig = path.join(__dirname, 'fixtures', 'site-config.json');
const rootConfig = path.join(__dirname, '..', 'site-config.json');
const artifactsDir =
  process.env.E2E_ARTIFACTS_DIR || path.join(__dirname, '..', 'e2e-artifacts');

const viewports = [
  { width: 1280, height: 900, name: '1280' },
  { width: 375, height: 800, name: '375' },
  { width: 320, height: 800, name: '320' },
] as const;

test.beforeEach(() => {
  copyFileSync(fixtureConfig, rootConfig);
});

test('(O28) owner admin bar visibility and layout', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByTestId('storefront-owner-admin-bar')).toHaveCount(0);
  await expect(page.getByTestId('storefront-manager-header-bar')).toHaveCount(0);

  await loginAsOwner(page, '/');
  await expect(page.getByTestId('storefront-owner-admin-bar')).toBeVisible({ timeout: 30_000 });
  await expect(page.getByTestId('storefront-manager-header-bar')).toHaveCount(0);
  await expect(page.getByTestId('storefront-owner-admin-link-dashboard')).toBeVisible();

  for (const vp of viewports) {
    await page.setViewportSize({ width: vp.width, height: vp.height });
    await page.goto('/');
    await expect(page.getByTestId('storefront-owner-admin-bar')).toBeVisible({ timeout: 30_000 });
    const bar = page.getByTestId('storefront-owner-admin-bar');
    const box = await bar.boundingBox();
    expect(box).toBeTruthy();
    if (box) {
      expect(box.y).toBeLessThan(120);
    }
    await page.screenshot({
      path: path.join(artifactsDir, `storefront-owner-admin-bar-${vp.name}.png`),
      fullPage: false,
    });
  }
});