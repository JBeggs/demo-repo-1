import { test, expect } from '@playwright/test';
import { gotoOnboardingHome } from './helpers/onboarding-progress';
import { copyFileSync } from 'fs';
import path from 'path';

const launched = path.join(__dirname, 'fixtures', 'site-config.json');
const unlaunched = path.join(__dirname, 'fixtures', 'site-config-unlaunched.json');
const rootConfig = path.join(__dirname, '..', 'site-config.json');

const contextSkipped = {
  target_customers: true,
  tone: true,
  usp: true,
  service_area: true,
  hours: true,
  social: true,
  cta: true,
} as const;

function extrasState(overrides: Record<string, unknown> = {}) {
  return {
    phase: 'optional_extras',
    chatLanguage: 'en',
    billingPlanId: 'grow',
    email: 'owner@test.co.za',
    password: 'secret12',
    companyName: 'Harbor Cafe',
    whatYouSell: 'Coffee',
    addressLine: '1 Main Rd',
    contactEmail: 'shop@test.co.za',
    contactPhoneSkipped: true,
    brandColor: '#0d9488',
    brandColorsConfirmed: true,
    layout: 'modern',
    layoutConfirmed: true,
    contextSkipped: { ...contextSkipped },
    siteMode: 'commerce',
    products: [{ localId: '1', name: 'Latte', price: '35', description: 'Hot', confirmed: true }],
    productsSkipped: false,
    optionalExtrasCompleted: false,
    featureConsent: {},
    ...overrides,
  };
}

test.afterEach(() => {
  copyFileSync(launched, rootConfig);
});

test('(E1) custom domain and Cal.com extras stay selected after reload', async ({ page }) => {
  copyFileSync(unlaunched, rootConfig);
  await gotoOnboardingHome(page);

  const state = extrasState();
  const putRes = await page.request.put('/api/onboarding/progress', {
    data: { state, messages: [], screen: 'chat' },
  });
  expect(putRes.ok()).toBeTruthy();
  const afterPut = await page.request.get('/api/onboarding/progress');
  expect((await afterPut.json()).draft?.state?.phase).toBe('optional_extras');
  await page.reload();
  await page.getByTestId('onboarding-progress-hydrated').waitFor({ state: 'attached' });

  await expect(page.getByTestId('onboarding-optional-extras')).toBeVisible({ timeout: 30_000 });

  await page.getByTestId('onboarding-optional-extra-custom_domain').click();
  await expect(page.getByTestId('onboarding-optional-extra-custom_domain')).toHaveAttribute(
    'aria-pressed',
    'true'
  );

  await page.getByTestId('onboarding-optional-extra-calcom_bookings').click();
  await expect(page.getByTestId('onboarding-optional-extra-calcom_bookings')).toHaveAttribute(
    'aria-pressed',
    'true'
  );

  await expect
    .poll(async () => {
      const progress = await page.request.get('/api/onboarding/progress');
      const body = (await progress.json()) as {
        draft?: { state?: { featureConsent?: Record<string, boolean> } };
      };
      return body.draft?.state?.featureConsent?.custom_domain === true;
    })
    .toBe(true);

  await page.reload();
  await expect(page.getByTestId('onboarding-optional-extras')).toBeVisible({ timeout: 30_000 });
  await expect(page.getByTestId('onboarding-optional-extra-custom_domain')).toHaveAttribute(
    'aria-pressed',
    'true'
  );
  await expect(page.getByTestId('onboarding-optional-extra-calcom_bookings')).toHaveAttribute(
    'aria-pressed',
    'true'
  );

  const progress = await page.request.get('/api/onboarding/progress');
  const body = (await progress.json()) as {
    draft?: { state?: { featureConsent?: Record<string, boolean> } };
  };
  expect(body.draft?.state?.featureConsent?.custom_domain).toBe(true);
  expect(body.draft?.state?.featureConsent?.calcom_bookings).toBe(true);
});

test('(E2) domain and Cal.com links persist in draft after chat entry', async ({ page }) => {
  copyFileSync(unlaunched, rootConfig);
  await gotoOnboardingHome(page);

  const state = extrasState({
    phase: 'custom_domain_name',
    optionalExtrasCompleted: true,
    featureConsent: { custom_domain: true, calcom_bookings: true },
    optionalExtrasSelectedIds: ['custom_domain', 'calcom_bookings'],
  });

  const putRes = await page.request.put('/api/onboarding/progress', {
    data: { state, messages: [], screen: 'chat' },
  });
  expect(putRes.ok()).toBeTruthy();
  await page.reload();
  await page.getByTestId('onboarding-progress-hydrated').waitFor({ state: 'attached' });

  const domainInput = page.getByPlaceholder(/yourbusiness\.co\.za/i);
  await expect(domainInput).toBeVisible({ timeout: 30_000 });
  await domainInput.fill('shop.harborcafe.co.za');
  await page.getByRole('button', { name: /Send message/i }).click();

  await expect(page.getByText(/shop\.harborcafe\.co\.za/i)).toBeVisible({ timeout: 30_000 });
  await expect(page.getByText(/Cal.com booking link/i)).toBeVisible({ timeout: 30_000 });
  await page
    .getByPlaceholder(/cal\.com/i)
    .fill('https://cal.com/harborcafe/consult');
  await page.getByRole('button', { name: /Send message/i }).click();

  await expect
    .poll(async () => {
      const progress = await page.request.get('/api/onboarding/progress');
      const body = (await progress.json()) as {
        draft?: {
          state?: {
            requestedCustomDomain?: string;
            calcomBookingUrl?: string;
            customDomainTld?: string;
            customDomainPriceZar?: number;
          };
        };
      };
      const state = body.draft?.state;
      if (
        state?.requestedCustomDomain !== 'shop.harborcafe.co.za' ||
        state?.customDomainTld !== 'co.za' ||
        state?.customDomainPriceZar !== 118.8 ||
        state?.calcomBookingUrl !== 'https://cal.com/harborcafe/consult'
      ) {
        return null;
      }
      return state;
    })
    .not.toBeNull();
});