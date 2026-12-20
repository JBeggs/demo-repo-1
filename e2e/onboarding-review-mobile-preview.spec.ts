import { test, expect } from '@playwright/test';
import { gotoOnboardingHome } from './helpers/onboarding-progress';
import { copyFileSync } from 'fs';
import path from 'path';

const launched = path.join(__dirname, 'fixtures', 'site-config.json');
const unlaunched = path.join(__dirname, 'fixtures', 'site-config-unlaunched.json');
const rootConfig = path.join(__dirname, '..', 'site-config.json');

const reviewState = {
  phase: 'review',
  chatLanguage: 'en',
  billingPlanId: 'grow',
  companyName: 'Sunrise Bakery',
  whatYouSell: 'Artisan bread and coffee',
  description: 'Fresh daily bakes.',
  email: 'owner@sunrise.test',
  password: 'secret12',
  contactEmail: 'hello@sunrise.test',
  addressLine: '12 Main St',
  brandColor: '#7c3aed',
  secondaryColor: '#f59e0b',
  brandColorsConfirmed: true,
  layout: 'modern',
  layoutConfirmed: true,
  headerVariant: 'balanced',
  footerVariant: 'standard',
  primaryCta: 'Order now',
  siteMode: 'commerce',
  products: [
    { localId: 'p1', name: 'Sourdough', price: '45', description: 'Loaf', confirmed: true },
    { localId: 'p2', name: 'Croissant', price: '28', description: 'Butter', confirmed: true },
  ],
  pageContent: {
    shop: { heading: 'Fresh from the oven', intro: 'Baked every morning.' },
  },
  answerReview: { completed: true },
  optionalExtrasCompleted: true,
} as const;

test.use({ viewport: { width: 390, height: 844 } });

test.afterEach(() => {
  copyFileSync(launched, rootConfig);
});

test('(R1) mobile final review preview is a full-screen sheet; tabs stay reachable after close', async ({
  page,
}) => {
  copyFileSync(unlaunched, rootConfig);
  await gotoOnboardingHome(page);

  await page.request.put('/api/onboarding/progress', {
    data: { state: reviewState, messages: [], screen: 'review' },
  });
  await page.reload();

  await expect(page.getByTestId('onboarding-review-panel')).toBeVisible({ timeout: 30_000 });
  await expect(page.getByRole('heading', { name: 'Final review' })).toBeVisible();

  const tabs = page.getByTestId('onboarding-review-tabs');
  await expect(tabs).toBeVisible();
  await page.getByTestId('onboarding-review-tab-brand').click();
  await expect(page.getByText(/brand colour|logo/i).first()).toBeVisible();

  await page.getByTestId('onboarding-review-tab-business').click();
  const companyField = page.getByLabel('Company name');
  await expect(companyField).toBeVisible();
  await companyField.scrollIntoViewIfNeeded();
  const footer = page.getByRole('button', { name: 'Launch my site' });
  const box = await companyField.boundingBox();
  const footerBox = await footer.boundingBox();
  expect(box && footerBox).toBeTruthy();
  if (box && footerBox) {
    expect(box.y + box.height).toBeLessThan(footerBox.y);
  }

  await page.getByTestId('onboarding-review-show-preview').click();
  const dialog = page.getByTestId('onboarding-review-preview-dialog');
  await expect(dialog).toBeVisible();
  await expect(dialog.getByText('Sunrise Bakery').first()).toBeVisible();
  await expect(dialog.getByText('Fresh from the oven')).toBeVisible();
  await expect(dialog.getByText('Sourdough')).toBeVisible();

  await page.getByTestId('onboarding-review-close-preview').click();
  await expect(dialog).toBeHidden();
  await expect(page.getByTestId('onboarding-review-tabs')).toBeVisible();
  await page.getByTestId('onboarding-review-tab-contact').click();
  await expect(page.getByLabel('Contact email')).toBeVisible();
});