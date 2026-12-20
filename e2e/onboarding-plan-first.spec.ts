import { test, expect } from '@playwright/test';
import { gotoOnboardingHome } from './helpers/onboarding-progress';
import { copyFileSync } from 'fs';
import path from 'path';

const launched = path.join(__dirname, 'fixtures', 'site-config.json');
const unlaunched = path.join(__dirname, 'fixtures', 'site-config-unlaunched.json');
const rootConfig = path.join(__dirname, '..', 'site-config.json');

test.afterEach(() => {
  copyFileSync(launched, rootConfig);
});

test('(P1) plan cards appear before owner email step', async ({ page }) => {
  copyFileSync(unlaunched, rootConfig);
  await page.goto('/');
  await page.getByRole('button', { name: /^English$/i }).click();
  await expect(page.getByTestId('onboarding-selectable-plans')).toBeVisible();
  await page.getByTestId('onboarding-plan-card-free').click();
  await expect(page.getByText(/owner account/i)).toBeVisible({ timeout: 15_000 });
  await expect(page.getByTestId('onboarding-pricing-plans')).toHaveCount(0);
});

test('(P2) Free plan shows upgrade prompt for custom domain extra', async ({ page }) => {
  copyFileSync(unlaunched, rootConfig);
  await gotoOnboardingHome(page);
  await page.evaluate(() => localStorage.removeItem('sitebuilder_onboarding_progress_v1'));

  const state = {
    phase: 'optional_extras',
    chatLanguage: 'en',
    billingPlanId: 'free',
    companyName: 'Plan Test Shop',
    email: 'owner@plan.test',
    password: 'test-password-1',
    whatYouSell: 'Widgets',
    targetCustomers: 'Everyone',
    toneOfVoice: 'Friendly',
    uniqueSellingPoints: 'Fast',
    serviceArea: 'Cape Town',
    openingHours: '9-5',
    primaryCta: 'Buy',
    addressParts: { city: 'Cape Town', onlineOnly: true },
    contactEmail: 'shop@plan.test',
    brandColor: '#4f46e5',
    secondaryColor: '#818cf8',
    brandColorsConfirmed: true,
    layout: 'modern',
    headerVariant: 'centered',
    footerVariant: 'simple',
    layoutConfirmed: true,
    pageContent: {
      about: { headline: 'About', body: 'Us' },
      contact: { headline: 'Contact', body: 'Hi' },
      shop: { headline: 'Shop', body: 'Buy' },
    },
    products: [{ localId: '1', name: 'Widget', price: '10', description: 'Nice', confirmed: true }],
    siteMode: 'commerce',
    optionalExtrasCompleted: false,
    featureConsent: {},
  };

  await page.request.put('/api/onboarding/progress', {
    data: { state, messages: [], screen: 'chat' },
  });

  await page.reload();
  await expect(page.getByTestId('onboarding-optional-extras')).toBeVisible({ timeout: 30_000 });
  await page.getByTestId('onboarding-optional-extra-custom_domain').click();
  await expect(page.getByTestId('optional-extra-plan-upgrade-confirm')).toBeVisible();
  await page.getByTestId('optional-extra-plan-upgrade-confirm').click();
  await expect(page.getByTestId('onboarding-optional-extra-custom_domain')).toHaveAttribute(
    'aria-pressed',
    'true'
  );
  await expect(page.getByText(/Start/i).first()).toBeVisible();
});