import { test, expect } from '@playwright/test';
import path from 'path';

const artifactsDir =
  process.env.E2E_ARTIFACTS_DIR || path.join(__dirname, '..', 'e2e-artifacts');

const viewports = [
  { width: 1280, height: 900, name: '1280' },
  { width: 375, height: 800, name: '375' },
  { width: 320, height: 800, name: '320' },
] as const;

test('(O29) storefront placeholders when no images', async ({ page }) => {
  for (const vp of viewports) {
    await page.setViewportSize({ width: vp.width, height: vp.height });

    await page.goto('/');
    await expect(page.locator('header').getByRole('img', { name: /Sunrise Bakery logo/i })).toBeVisible({
      timeout: 30_000,
    });
    await expect(page.getByRole('img', { name: /homepage banner placeholder/i })).toBeVisible();
    const homeOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1
    );
    expect(homeOverflow).toBe(false);
    await page.screenshot({
      path: path.join(artifactsDir, `storefront-placeholders-home-${vp.name}.png`),
      fullPage: false,
    });

    await page.goto('/shop');
    await expect(page.getByRole('img', { name: /Sourdough Loaf.*placeholder/i }).first()).toBeVisible();
    await page.screenshot({
      path: path.join(artifactsDir, `storefront-placeholders-shop-${vp.name}.png`),
      fullPage: false,
    });

    await page.goto('/shop/sourdough-loaf');
    await expect(page.getByRole('img', { name: /Sourdough Loaf.*placeholder/i })).toBeVisible();
    await page.screenshot({
      path: path.join(artifactsDir, `storefront-placeholders-product-${vp.name}.png`),
      fullPage: false,
    });

    await page.goto('/demo-news');
    await expect(
      page.getByRole('img', { name: /Schools rugby finals.*article image placeholder/i }).first()
    ).toBeVisible({ timeout: 30_000 });
    await page.screenshot({
      path: path.join(artifactsDir, `storefront-placeholders-news-${vp.name}.png`),
      fullPage: false,
    });
  }
});