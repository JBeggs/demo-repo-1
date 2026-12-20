import { test, expect } from '@playwright/test';
import { copyFileSync } from 'fs';
import path from 'path';
import { loginAsSuperuser } from './helpers/auth';

const fixtureConfig = path.join(__dirname, 'fixtures', 'site-config.json');
const rootConfig = path.join(__dirname, '..', 'site-config.json');

test('(9) wipe writable then progress DELETE still succeeds for superuser', async ({
  page,
  request,
}) => {
  copyFileSync(fixtureConfig, rootConfig);
  const wipe = await request.post('/api/test/e2e/wipe-writable');
  expect(wipe.ok()).toBeTruthy();
  await loginAsSuperuser(page, '/owner');
  page.once('dialog', (d) => d.accept());
  const del = await page.evaluate(async () => {
    const res = await fetch('/api/onboarding/progress', {
      method: 'DELETE',
      credentials: 'include',
      headers: { Authorization: `Bearer ${JSON.parse(localStorage.getItem('auth_tokens') || '{}').access}` },
    });
    const body = await res.json();
    return { status: res.status, body };
  });
  expect(del.status).toBe(200);
  expect(del.body.ok).toBe(true);
});

test('(10) PUT progress after writable wipe returns ok (disk optional on Vercel)', async ({
  page,
}) => {
  copyFileSync(
    path.join(__dirname, 'fixtures', 'site-config-unlaunched.json'),
    path.join(__dirname, '..', 'site-config.json')
  );
  await page.goto('/');
  await page.request.post('/api/test/e2e/wipe-writable');
  await page.request.get('/api/ai/usage');
  const put = await page.request.put('/api/onboarding/progress', {
    data: {
      state: { companyName: 'Ephemeral Co', products: [] },
      messages: [],
      screen: 'chat',
    },
  });
  expect(put.ok()).toBeTruthy();
  const data = (await put.json()) as { ok?: boolean; warnings?: string[] };
  expect(data.ok).toBe(true);
});