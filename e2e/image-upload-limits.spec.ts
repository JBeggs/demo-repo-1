import { test, expect } from '@playwright/test';
import { copyFileSync } from 'fs';
import path from 'path';
import { loginAsOwner } from './helpers/auth';
import { gotoOnboardingHome } from './helpers/onboarding-progress';

const launched = path.join(__dirname, 'fixtures', 'site-config.json');
const unlaunched = path.join(__dirname, 'fixtures', 'site-config-unlaunched.json');
const rootConfig = path.join(__dirname, '..', 'site-config.json');

const IMAGE_UPLOAD_ACCEPT_ATTR = 'image/jpeg,image/png,image/webp,image/svg+xml';

const tinyPng = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
  'base64'
);

function oversizeBuffer(): Buffer {
  return Buffer.alloc(6 * 1024 * 1024, 1);
}

function trackImageUploadPosts(page: import('@playwright/test').Page): string[] {
  const posts: string[] = [];
  page.on('request', (req) => {
    if (req.method() !== 'POST') return;
    const url = req.url();
    if (
      url.includes('/api/test/e2e/product-image-upload') ||
      url.includes('/v1/products/images/upload') ||
      url.includes('/news/media')
    ) {
      posts.push(url);
    }
  });
  return posts;
}

test.afterEach(() => {
  copyFileSync(launched, rootConfig);
});

async function openOnboardingLogoUploadStep(page: import('@playwright/test').Page) {
  copyFileSync(unlaunched, rootConfig);
  await gotoOnboardingHome(page);
  await page.request.put('/api/onboarding/progress', {
    data: {
      state: {
        phase: 'logo',
        chatLanguage: 'en',
        brandingStep: 'logo_intro',
        billingPlanId: 'free',
        companyName: 'Upload Test Co',
        whatYouSell: 'Goods',
        brandColor: '#4f46e5',
        brandColorsConfirmed: true,
        layout: 'modern',
        layoutConfirmed: true,
        email: 'upload@test.co.za',
        password: 'secret1234',
        products: [],
      },
      messages: [],
      screen: 'chat',
    },
  });
  await page.reload();
  await page.getByTestId('onboarding-progress-hydrated').waitFor({
    state: 'attached',
    timeout: 60_000,
  });
}

const viewports = [
  { width: 1280, height: 900 },
  { width: 375, height: 800 },
  { width: 320, height: 800 },
] as const;

test.describe('image upload limits', () => {
  for (const vp of viewports) {
    test(`(I30-onb) limits visible on onboarding @${vp.width}`, async ({ page }) => {
      await page.setViewportSize(vp);
      await openOnboardingLogoUploadStep(page);
      await expect(page.getByTestId('image-upload-limits').first()).toBeVisible({
        timeout: 30_000,
      });
      await expect(page.getByTestId('image-upload-limits').first()).toContainText(/5 MB/i);
    });

    test(`(I30-prod) limits visible on owner product images @${vp.width}`, async ({ page }) => {
      await page.setViewportSize(vp);
      await loginAsOwner(page, '/products?tab=quick');
      await expect(page.getByTestId('image-upload-limits').first()).toBeVisible({
        timeout: 60_000,
      });
      await expect(page.getByTestId('image-upload-limits').first()).toContainText(/5 MB/i);
    });

    test(`(I30-news) limits visible on news hero image @${vp.width}`, async ({ page }) => {
      await page.setViewportSize(vp);
      await loginAsOwner(page, '/news');
      await expect(page.getByTestId('image-upload-limits').first()).toBeVisible({
        timeout: 60_000,
      });
      await expect(page.getByTestId('image-upload-limits').first()).toContainText(/5 MB/i);
    });
  }

  test('(I30b) onboarding rejects .heic before upload request', async ({ page }) => {
    const uploads = trackImageUploadPosts(page);
    await openOnboardingLogoUploadStep(page);
    await expect(page.getByTestId('image-upload-limits').first()).toBeVisible({ timeout: 60_000 });
    await page.locator('input[type="file"]').first().setInputFiles({
      name: 'photo.heic',
      mimeType: 'image/heic',
      buffer: tinyPng,
    });
    await expect(page.getByRole('alert').filter({ hasText: /photo\.heic/i })).toBeVisible();
    expect(uploads.length).toBe(0);
  });

  test('(I30c) onboarding accepts small png (no alert, no upload POST)', async ({ page }) => {
    const uploads = trackImageUploadPosts(page);
    await openOnboardingLogoUploadStep(page);
    await expect(page.getByTestId('image-upload-limits').first()).toBeVisible({ timeout: 60_000 });
    await page.locator('input[type="file"]').first().setInputFiles({
      name: 'logo.png',
      mimeType: 'image/png',
      buffer: tinyPng,
    });
    await expect(page.getByRole('alert').filter({ hasText: /reject|MB|JPEG|PNG/i })).toHaveCount(0);
    expect(uploads.length).toBe(0);
  });

  test('(I30d) owner product rejects 6 MB before upload', async ({ page }) => {
    const uploads = trackImageUploadPosts(page);
    await loginAsOwner(page, '/products?tab=quick');
    await expect(page.getByTestId('image-upload-limits').first()).toBeVisible({ timeout: 60_000 });
    await page
      .locator(`input[type="file"][accept="${IMAGE_UPLOAD_ACCEPT_ATTR}"]`)
      .first()
      .setInputFiles({
        name: 'huge.png',
        mimeType: 'image/png',
        buffer: oversizeBuffer(),
      });
    await expect(page.getByRole('alert').filter({ hasText: /huge\.png/i })).toBeVisible();
    expect(uploads.length).toBe(0);
  });

  test('(I30e) owner product rejects .gif before upload', async ({ page }) => {
    const uploads = trackImageUploadPosts(page);
    await loginAsOwner(page, '/products?tab=quick');
    await page
      .locator(`input[type="file"][accept="${IMAGE_UPLOAD_ACCEPT_ATTR}"]`)
      .first()
      .setInputFiles({
        name: 'bad.gif',
        mimeType: 'image/gif',
        buffer: tinyPng,
      });
    await expect(page.getByRole('alert').filter({ hasText: /bad\.gif/i })).toBeVisible();
    expect(uploads.length).toBe(0);
  });

  test('(I30f) owner product accepts small png (preview row, no upload POST)', async ({ page }) => {
    const uploads = trackImageUploadPosts(page);
    await loginAsOwner(page, '/products?tab=quick');
    await page
      .locator(`input[type="file"][accept="${IMAGE_UPLOAD_ACCEPT_ATTR}"]`)
      .first()
      .setInputFiles({
        name: 'ok.png',
        mimeType: 'image/png',
        buffer: tinyPng,
      });
    await expect(page.getByRole('alert').filter({ hasText: /reject|MB|gif/i })).toHaveCount(0);
    await expect(page.getByText('Main image')).toBeVisible({ timeout: 15_000 });
    expect(uploads.length).toBe(0);
  });

  test('(I30g) news composer rejects 6 MB before upload', async ({ page }) => {
    const uploads = trackImageUploadPosts(page);
    await loginAsOwner(page, '/news');
    await page
      .locator(`input[type="file"][accept="${IMAGE_UPLOAD_ACCEPT_ATTR}"]`)
      .first()
      .setInputFiles({
        name: 'big.png',
        mimeType: 'image/png',
        buffer: oversizeBuffer(),
      });
    await expect(page.getByRole('alert').filter({ hasText: /big\.png/i })).toBeVisible();
    expect(uploads.length).toBe(0);
  });

  test('(I30h) news composer rejects gif before upload', async ({ page }) => {
    const uploads = trackImageUploadPosts(page);
    await loginAsOwner(page, '/news');
    await page
      .locator(`input[type="file"][accept="${IMAGE_UPLOAD_ACCEPT_ATTR}"]`)
      .first()
      .setInputFiles({
        name: 'clip.gif',
        mimeType: 'image/gif',
        buffer: tinyPng,
      });
    await expect(page.getByRole('alert').filter({ hasText: /clip\.gif/i })).toBeVisible();
    expect(uploads.length).toBe(0);
  });

  test('(I30i) news composer accepts small png (preview, no upload POST)', async ({ page }) => {
    const uploads = trackImageUploadPosts(page);
    await loginAsOwner(page, '/news');
    await page
      .locator(`input[type="file"][accept="${IMAGE_UPLOAD_ACCEPT_ATTR}"]`)
      .first()
      .setInputFiles({
        name: 'hero.png',
        mimeType: 'image/png',
        buffer: tinyPng,
      });
    await expect(page.getByRole('alert').filter({ hasText: /reject|MB|gif/i })).toHaveCount(0);
    await expect(page.getByAltText('Preview')).toBeVisible({ timeout: 15_000 });
    expect(uploads.length).toBe(0);
  });
});