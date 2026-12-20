import { test, expect } from '@playwright/test';
import { copyFileSync, writeFileSync } from 'fs';
import path from 'path';

const launched = path.join(__dirname, 'fixtures', 'site-config.json');
const rootConfig = path.join(__dirname, '..', 'site-config.json');

test.afterEach(async ({ page, context }) => {
  await page.request.delete('/api/test/e2e/sitemap-products-force-error');
  await page.request.delete('/api/test/e2e/news-list-force-error');
  copyFileSync(launched, rootConfig);
  await context.clearCookies();
});

test('(S1) /sitemap.xml returns 503 when product catalog fetch fails', async ({ page }) => {
  copyFileSync(launched, rootConfig);
  const armed = await page.request.post('/api/test/e2e/sitemap-products-force-error', {
    data: { message: 'Backend returned 502 for /v1/public/demo-bakery/products/.' },
  });
  expect(armed.ok()).toBeTruthy();
  const res = await page.request.get('/sitemap.xml');
  expect(res.status()).toBe(503);
  const text = await res.text();
  expect(text).toContain('Backend returned 502 for /v1/public/demo-bakery/products/.');
});

test('(S2) /sitemap.xml returns 503 when article list fails', async ({ page }) => {
  copyFileSync(launched, rootConfig);
  const armed = await page.request.post('/api/test/e2e/news-list-force-error', {
    data: { status: 500 },
  });
  expect(armed.ok()).toBeTruthy();
  const res = await page.request.get('/sitemap.xml');
  expect(res.status()).toBe(503);
  const text = await res.text();
  expect(text).toContain('Backend returned 500 for /news/articles/.');
});

test('(S3) /sitemap.xml returns 503 when site config is not configured', async ({ page }) => {
  writeFileSync(rootConfig, JSON.stringify({ configured: false }, null, 2));
  const res = await page.request.get('/sitemap.xml');
  expect(res.status()).toBe(503);
  const text = await res.text();
  expect(text).toContain('Site not configured.');
});