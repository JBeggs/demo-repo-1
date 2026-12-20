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

test('(B1) generate banner asks for context and sends notes to API', async ({ page }) => {
  copyFileSync(unlaunched, rootConfig);
  await gotoOnboardingHome(page);

  const state = {
    phase: 'logo',
    chatLanguage: 'en',
    brandingStep: 'banner_intro',
    companyName: 'Harbor Cafe',
    whatYouSell: 'Coffee and pastries',
    brandColor: '#0d9488',
    description: 'Cozy waterfront cafe',
    logoDataUrl: 'data:image/png;base64,placeholder',
    billingPlanId: 'free',
    layout: 'modern',
    headerVariant: 'centered',
    footerVariant: 'simple',
    brandColorsConfirmed: true,
    layoutConfirmed: true,
    email: 'owner@test.co.za',
    password: 'secret12',
    addressLine: '1 Main Rd',
    contactEmail: 'shop@test.co.za',
    contactPhoneSkipped: true,
    products: [],
    contextSkipped: {
      target_customers: true,
      tone: true,
      usp: true,
      service_area: true,
      hours: true,
      social: true,
      cta: true,
    },
  };

  await page.request.put('/api/onboarding/progress', {
    data: { state, messages: [], screen: 'chat' },
  });
  await page.reload();

  let capturedNotes: string | undefined;
  await page.route('**/api/onboarding/generate-images', async (route) => {
    const body = route.request().postDataJSON() as {
      kind?: string;
      state?: { bannerGenerationNotes?: string };
    };
    capturedNotes = body.state?.bannerGenerationNotes;
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        ok: true,
        status: 'done',
        state: { ...state, brandingStep: 'banner_pick' },
        imageDataUrls: ['data:image/png;base64,YmFubmVy'],
      }),
    });
  });

  await page.getByRole('button', { name: /Generate banner with AI/i }).click();
  await expect(page.getByText(/homepage banner show or say/i)).toBeVisible({ timeout: 15_000 });
  await expect(page.getByText(/Harbor Cafe/i).first()).toBeVisible();
  await expect(page.getByText(/Suggested starting point/i)).toBeVisible();

  const brief = 'Harbor sunset, pastry table, headline Fresh roasts daily';
  await page.getByPlaceholder(/homepage banner/i).fill(brief);
  await page.getByRole('button', { name: /Send message/i }).click();

  await expect
    .poll(() => capturedNotes, { timeout: 30_000 })
    .toBe(brief);
});