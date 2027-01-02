import { test, expect } from '@playwright/test';
import { copyFileSync, readFileSync } from 'fs';
import path from 'path';
import { mergeOnboardingStatePreservingBrowserFields } from '../src/lib/onboarding/onboarding-browser-owned-state';
import { OWNER_EMAIL_MY_ACCOUNT_TOKEN } from '../src/lib/onboarding/onboarding-registration-tokens';
import { seedOpeningMessages } from '../src/lib/onboarding/opening-turn';
import { emptyOnboardingState } from '../src/lib/onboarding/types';
import {
  E2E_COMPANY_ID,
  E2E_OWNER_EMAIL,
  E2E_OWNER_PASSWORD,
  E2E_SUPERUSER_EMAIL,
  E2E_SUPERUSER_PASSWORD,
  loginAsOwner,
  loginAsSuperuser,
} from './helpers/auth';

const launched = path.join(__dirname, 'fixtures', 'site-config.json');
const unlaunched = path.join(__dirname, 'fixtures', 'site-config-unlaunched.json');
const rootConfig = path.join(__dirname, '..', 'site-config.json');

test.afterEach(() => {
  copyFileSync(launched, rootConfig);
});

test('(M2a) unlaunched site launches via confirm with mock publish', async ({ page }) => {
  copyFileSync(unlaunched, rootConfig);
  let githubCalls = 0;
  await page.route('https://api.github.com/**', async (route) => {
    githubCalls += 1;
    await route.abort();
  });

  await page.goto('/');
  await expect(page.locator('body')).toContainText(/language|onboarding|set up|Sunrise/i);

  const access = 'mock-access';
  const companyId = E2E_COMPANY_ID;
  const state = {
    phase: 'review',
    companyName: 'Sunrise Bakery',
    contactEmail: 'hello@sunrise.test',
    description: 'Artisan bread daily.',
    layout: 'modern',
    brandColor: '#6366f1',
    billingPlanId: 'grow',
    chatLanguage: 'en',
    products: [],
    layoutConfirmed: true,
    brandColorsConfirmed: true,
    siteMode: 'commerce',
    email: E2E_OWNER_EMAIL,
    password: E2E_OWNER_PASSWORD,
    accessToken: access,
    backendCompanyId: companyId,
    backendCompanySlug: 'demo-bakery',
    optionalExtrasCompleted: true,
    answerReview: { completed: true },
  };

  const res = await page.request.post('/api/onboarding/confirm', {
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${access}`,
      'X-Company-Id': companyId,
    },
    data: { state, accessToken: access, companyId },
  });
  const body = await res.json();
  expect(res.ok(), `launch failed ${res.status()}: ${JSON.stringify(body).slice(0, 400)}`).toBeTruthy();
  expect(body.success).toBe(true);
  expect(String(body.commitSha || '')).toMatch(/^mock-/);
  expect(githubCalls).toBe(0);

  const cfg = JSON.parse(readFileSync(rootConfig, 'utf8')) as { configured?: boolean; name?: string };
  expect(cfg.configured).toBe(true);
  expect(cfg.name).toBe('Sunrise Bakery');
});

test('(M2c) superuser with login member company launches new tenant via companies/launch', async ({
  page,
}) => {
  test.setTimeout(180_000);
  copyFileSync(unlaunched, rootConfig);
  await page.route('https://api.github.com/**', async (route) => {
    await route.abort();
  });

  const state = {
    phase: 'review' as const,
    companyName: 'Superuser Sunrise Bakery',
    contactEmail: 'hello@sunrise.test',
    description: 'Launched by platform superuser.',
    layout: 'modern' as const,
    brandColor: '#6366f1',
    billingPlanId: 'grow' as const,
    chatLanguage: 'en',
    products: [],
    layoutConfirmed: true,
    brandColorsConfirmed: true,
    siteMode: 'commerce' as const,
    email: E2E_SUPERUSER_EMAIL,
    password: E2E_SUPERUSER_PASSWORD,
    optionalExtrasCompleted: true,
    answerReview: { completed: true },
  };

  const res = await page.request.post('/api/onboarding/confirm', {
    headers: { 'Content-Type': 'application/json' },
    data: { state },
  });
  const body = (await res.json()) as { success?: boolean; companyId?: string };
  expect(res.ok(), `launch failed ${res.status()}: ${JSON.stringify(body).slice(0, 400)}`).toBeTruthy();
  expect(body.success).toBe(true);
  expect(body.companyId).toBe(E2E_COMPANY_ID);
  expect(body.companyId).not.toBe('8ed3d1ba-10a8-4646-ae18-880935f0ce96');

  const cfg = JSON.parse(readFileSync(rootConfig, 'utf8')) as {
    configured?: boolean;
    name?: string;
    companyId?: string;
  };
  expect(cfg.configured).toBe(true);
  expect(cfg.name).toBe('Superuser Sunrise Bakery');
  expect(cfg.companyId).toBe(E2E_COMPANY_ID);

  await loginAsSuperuser(page, '/owner?tab=settings');
  await expect(page.getByRole('button', { name: /Save settings/i })).toBeVisible({
    timeout: 60_000,
  });
  const desc = page.getByLabel(/Meta description/i);
  if (await desc.isVisible()) {
    await desc.fill(`Superuser E2E meta ${Date.now()}`);
  }
  const saveRes = page.waitForResponse(
    (r) => r.url().includes('/api/owner/settings') && r.request().method() === 'PATCH'
  );
  await page.getByRole('button', { name: /Save settings/i }).click();
  const save = await saveRes;
  expect(save.ok()).toBeTruthy();
  const saveBody = (await save.json()) as { ok?: boolean };
  expect(saveBody.ok).toBe(true);

  await page.goto('/owner');
  await expect(page.getByRole('heading', { name: 'Superuser Sunrise Bakery' })).toBeVisible({
    timeout: 60_000,
  });
});

test('(M2b) owner re-publish uses mock commit (no GitHub API)', async ({ page }) => {
  copyFileSync(launched, rootConfig);
  let githubCalls = 0;
  await page.route('https://api.github.com/**', async (route) => {
    githubCalls += 1;
    await route.abort();
  });

  await loginAsOwner(page, '/owner');
  const creds = await page.evaluate(() => {
    const raw = localStorage.getItem('auth_tokens');
    return raw ? (JSON.parse(raw) as { access?: string }) : {};
  });
  expect(creds.access).toBeTruthy();

  const state = {
    companyName: 'Sunrise Bakery',
    contactEmail: 'hello@sunrise.test',
    description: 'Artisan bread daily.',
    layout: 'modern',
    brandColor: '#6366f1',
    billingPlanId: 'grow',
    chatLanguage: 'en',
    products: [],
  };

  const res = await page.request.patch('/api/onboarding/confirm', {
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${creds.access}`,
      'X-Company-Id': E2E_COMPANY_ID,
    },
    data: { state },
  });
  const body = await res.json();
  expect(res.ok(), `re-publish failed ${res.status()}: ${JSON.stringify(body).slice(0, 400)}`).toBeTruthy();
  expect(body.success).toBe(true);
  expect(String(body.commitSha || '')).toMatch(/^mock-/);
  expect(githubCalls).toBe(0);
});

test('(W1) password and product photo survive chat sanitization merge', async ({ request }) => {
  copyFileSync(unlaunched, rootConfig);
  const password = 'WizardPass1234';
  const imageDataUrl =
    'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';
  const state = {
    ...emptyOnboardingState(),
    phase: 'products' as const,
    chatLanguage: 'en' as const,
    companyName: 'Sunrise Bakery',
    email: E2E_OWNER_EMAIL,
    password,
    accessToken: 'mock-access-token',
    refreshToken: 'mock-refresh-token',
    products: [
      {
        localId: 'local-1',
        name: 'Sourdough',
        description: 'Daily bake',
        price: '45',
        imageDataUrl,
        confirmed: true,
      },
    ],
  };
  const messages = [
    ...seedOpeningMessages(),
    { id: 'u1', role: 'user' as const, content: '__products_later__', createdAt: Date.now() },
  ];
  const res = await request.post('/api/onboarding/chat', {
    data: { messages, state },
  });
  expect(res.ok()).toBeTruthy();
  const data = (await res.json()) as { state?: typeof state };
  const merged = mergeOnboardingStatePreservingBrowserFields(state, data.state!);
  expect(merged.password).toBe(password);
  expect(merged.products[0]?.imageDataUrl).toBe(imageDataUrl);
});

test('(W2) existing-account token advances past email step', async ({ request }) => {
  copyFileSync(unlaunched, rootConfig);
  const state = {
    ...emptyOnboardingState(),
    phase: 'account_email' as const,
    chatLanguage: 'en' as const,
    billingPlanId: 'grow' as const,
    pendingOwnerEmail: E2E_OWNER_EMAIL,
    ownerEmailRegistration: {
      email: E2E_OWNER_EMAIL,
      available: false,
      checkedAt: Date.now(),
    },
  };
  const messages = [
    ...seedOpeningMessages(),
    {
      id: 'u-email',
      role: 'user' as const,
      content: OWNER_EMAIL_MY_ACCOUNT_TOKEN,
      createdAt: Date.now(),
    },
  ];
  const res = await request.post('/api/onboarding/chat', { data: { messages, state } });
  expect(res.ok()).toBeTruthy();
  const data = (await res.json()) as {
    state?: { phase?: string; ownerEmailUseExistingAccount?: boolean };
  };
  expect(data.state?.phase).toBe('account_password');
  expect(data.state?.ownerEmailUseExistingAccount).toBe(true);
});

test('(W3) 375px terminal step counter stays within viewport', async ({ page }) => {
  copyFileSync(unlaunched, rootConfig);
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto('/');
  await expect(page.getByTestId('onboarding-progress-hydrated')).toBeVisible({ timeout: 60_000 });
  const counter = page.getByTestId('onboarding-terminal-step-counter');
  await expect(counter).toBeVisible();
  await expect(page.getByTestId('onboarding-overall-progress-bar')).toBeVisible();
  await expect(page.getByTestId('onboarding-terminal-progress-description')).not.toContainText('/');
  const box = await counter.boundingBox();
  expect(box?.width).toBeLessThanOrEqual(375);
});
