import { test, expect } from '@playwright/test';
import { copyFileSync } from 'fs';
import path from 'path';

const fixture = path.join(__dirname, 'fixtures', 'site-config-news.json');
const launched = path.join(__dirname, 'fixtures', 'site-config.json');
const rootConfig = path.join(__dirname, '..', 'site-config.json');

test.afterEach(async ({ page, context }) => {
  await page.request.delete('/api/test/e2e/news-list-force-error');
  const cleared = await page.request.get('/api/news/search?q=council');
  expect(cleared.status()).toBe(200);
  await context.clearCookies();
  copyFileSync(launched, rootConfig);
});

test('(N2) news articles page shows visible error when article list fails', async ({
  page,
}) => {
  copyFileSync(fixture, rootConfig);
  const armed = await page.request.post('/api/test/e2e/news-list-force-error', {
    data: { status: 500 },
  });
  expect(armed.ok()).toBeTruthy();
  const armedBody = (await armed.json()) as { status?: number | null };
  expect(armedBody.status).toBe(500);
  const searchProbe = await page.request.get('/api/news/search?q=council');
  expect(searchProbe.status()).toBe(503);

  await page.goto('/articles');
  const alert = page.getByTestId('news-articles-load-error');
  await expect(alert).toBeVisible({ timeout: 60_000 });
  await expect(alert).toContainText('Backend returned 500 for /news/articles/.');
});