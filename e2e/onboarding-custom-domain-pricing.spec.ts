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

function domainStepState() {
  return {
    phase: 'custom_domain_name',
    chatLanguage: 'en',
    billingPlanId: 'grow',
    companyName: 'Harbor Cafe',
    whatYouSell: 'Coffee',
    email: 'owner@test.co.za',
    password: 'secret12',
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
    optionalExtrasCompleted: true,
    featureConsent: { custom_domain: true },
  };
}

test.afterEach(() => {
  copyFileSync(launched, rootConfig);
});

test('(D1) unsupported domain TLD shows supported price list', async ({ page }) => {
  copyFileSync(unlaunched, rootConfig);
  await gotoOnboardingHome(page);

  await page.request.put('/api/onboarding/progress', {
    data: { state: domainStepState(), messages: [], screen: 'chat' },
  });
  await page.reload();

  await page.getByPlaceholder(/yourbusiness\.co\.za/i).fill('shop.harborcafe.io');
  await page.getByRole('button', { name: /Send message/i }).click();

  await expect(page.getByText(/not supported yet/i)).toBeVisible({ timeout: 30_000 });
  await expect(page.getByText(/\.co\.za R118\.80\/yr/i)).toBeVisible();

  const progress = await page.request.get('/api/onboarding/progress');
  const body = (await progress.json()) as {
    draft?: { state?: { requestedCustomDomain?: string } };
  };
  expect(body.draft?.state?.requestedCustomDomain).toBeFalsy();
});

test('(D2) Start plan card lists yearly domain registration prices', async ({ page }) => {
  copyFileSync(unlaunched, rootConfig);
  await gotoOnboardingHome(page);

  const state = {
    phase: 'choose_plan',
    chatLanguage: 'en',
    siteMode: 'commerce',
  };
  await page.request.put('/api/onboarding/progress', {
    data: { state, messages: [], screen: 'chat' },
  });
  await page.reload();

  const startCard = page.getByTestId('onboarding-plan-card-start');
  await expect(startCard).toBeVisible({ timeout: 30_000 });
  await expect(startCard.getByText(/Domain registration is yearly/i)).toBeVisible();
  await expect(startCard.getByText(/\.online R36\.00\/yr/i)).toBeVisible();
});