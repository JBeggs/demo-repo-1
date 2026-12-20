import { test, expect } from '@playwright/test';
import { copyFileSync } from 'fs';
import path from 'path';
import { loginAsOwner } from './helpers/auth';

const fixture = path.join(__dirname, 'fixtures', 'site-config-news.json');
const launched = path.join(__dirname, 'fixtures', 'site-config.json');
const rootConfig = path.join(__dirname, '..', 'site-config.json');

test.beforeEach(async ({ request, context }) => {
  await request.delete('/api/test/e2e/news-list-force-error');
  await context.clearCookies();
});

test.afterEach(() => {
  copyFileSync(launched, rootConfig);
});

test('(N1) news tenant renders articles and sends tenant headers on list fetch', async ({
  page,
}) => {
  copyFileSync(fixture, rootConfig);
  await page.goto('/');
  await expect(page.getByText(/Council approves new community hall hours/i).first()).toBeVisible({
    timeout: 60_000,
  });

  await page.request.get('/api/news/search?q=council');
  const probe = await page.request.get('/api/test/e2e/news-tenant-headers');
  expect(probe.ok()).toBeTruthy();
  const body = (await probe.json()) as {
    expected: { companyId: string; companySlug: string };
    lastListHeaders: Record<string, string>;
  };
  expect(body.expected.companySlug).toBe('demo-news');
  expect(body.expected.companyId).toBe('00000000-0000-4000-8000-000000000101');
  expect(body.lastListHeaders['X-Company-Id']).toBe(body.expected.companyId);
  expect(body.lastListHeaders['X-Company-Slug']).toBe(body.expected.companySlug);

  await loginAsOwner(page, '/owner');
  await expect(page.getByRole('heading', { name: /Demo News Desk/i })).toBeVisible({
    timeout: 60_000,
  });
});