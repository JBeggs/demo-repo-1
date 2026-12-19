import { test, expect, type Page } from '@playwright/test';
import { copyFileSync } from 'fs';
import path from 'path';
import sharp from 'sharp';
import { gotoOnboardingHome } from './helpers/onboarding-progress';
import { BANNER_TARGET_HEIGHT, BANNER_TARGET_WIDTH } from '../src/lib/brand-image-spec';
import { uiString } from '../src/lib/i18n/onboarding-ui';

const launched = path.join(__dirname, 'fixtures', 'site-config.json');
const unlaunched = path.join(__dirname, 'fixtures', 'site-config-unlaunched.json');
const rootConfig = path.join(__dirname, '..', 'site-config.json');

test.beforeEach(() => {
  copyFileSync(unlaunched, rootConfig);
});
test.afterEach(() => {
  copyFileSync(launched, rootConfig);
});

function bannerSeed(chatLanguage: string) {
  return {
    phase: 'logo',
    chatLanguage,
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
}

async function dims(dataUrl: string) {
  const m = dataUrl.match(/^data:([^;]+);base64,(.+)$/);
  if (!m) throw new Error('not a data url: ' + dataUrl.slice(0, 40));
  const meta = await sharp(Buffer.from(m[2], 'base64')).metadata();
  return { mime: m[1], width: meta.width, height: meta.height };
}

type DonePayload = {
  imageUrls: string[];
  candidateFullUrls: string[];
  candidateFullSizes: { width: number; height: number }[];
};

/** Opens the banner step and returns the real (mock-backend) done payload. */
async function generateBanners(
  page: Page,
  chatLanguage: string,
  patch?: (body: DonePayload) => void
): Promise<DonePayload> {
  let donePayload: DonePayload | undefined;
  await page.route('**/api/onboarding/generate-images', async (route) => {
    const res = await route.fetch();
    const body = (await res.json()) as DonePayload;
    patch?.(body);
    donePayload = body;
    await route.fulfill({ response: res, json: body });
  });
  await gotoOnboardingHome(page);
  // Generation is already requested in the saved state, so the wizard starts it on load in any language.
  await page.request.put('/api/onboarding/progress', {
    data: {
      state: {
        ...bannerSeed(chatLanguage),
        pendingImageGeneration: 'banner',
        brandImageGenerationStartedAt: Date.now(),
      },
      messages: [],
      screen: 'chat',
    },
  });
  await page.reload();
  await expect(page.getByTestId('onboarding-banner-candidate').first()).toBeVisible({ timeout: 60_000 });
  expect(donePayload).toBeTruthy();
  return donePayload!;
}

for (const vp of [
  { width: 1280, height: 900 },
  { width: 390, height: 844 },
] as const) {
  test(`(BR1) generated banner keeps the target size from generation to the picked banner @${vp.width}`, async ({
    page,
  }) => {
    await page.setViewportSize(vp);
    const done = await generateBanners(page, 'en');

    // Generated: every candidate is the target size and the server reports it.
    expect(done.candidateFullSizes).toHaveLength(3);
    for (const [i, size] of done.candidateFullSizes.entries()) {
      expect(size, `candidate ${i + 1} size reported by the server`).toEqual({
        width: BANNER_TARGET_WIDTH,
        height: BANNER_TARGET_HEIGHT,
      });
      const full = await dims(done.candidateFullUrls[i]);
      expect({ w: full.width, h: full.height }, `candidate ${i + 1} full image`).toEqual({
        w: BANNER_TARGET_WIDTH,
        h: BANNER_TARGET_HEIGHT,
      });
      // The preview is a thumbnail of the same aspect and is never what gets stored.
      const thumb = await dims(done.imageUrls[i]);
      expect(thumb.mime).toBe('image/webp');
      expect(thumb.width! / thumb.height!).toBeCloseTo(BANNER_TARGET_WIDTH / BANNER_TARGET_HEIGHT, 1);
      expect(thumb.width!).toBeGreaterThanOrEqual(1000);
    }

    // The picker shows banners as wide tiles with the real pixel size.
    const tile = page.getByTestId('onboarding-banner-candidate').first();
    const box = (await tile.boundingBox())!;
    expect(box.width / box.height, 'banner tile is wide, not square').toBeGreaterThan(2);
    await expect(page.getByTestId('onboarding-banner-size').first()).toContainText(
      `${BANNER_TARGET_WIDTH}\u00d7${BANNER_TARGET_HEIGHT} px`
    );
    await expect(page.getByTestId('onboarding-banner-low-res-note')).toHaveCount(0);

    // Picked: the banner sent on is the full image, not the thumbnail.
    const chatReq = page.waitForRequest(
      (r) => r.url().includes('/api/onboarding/chat') && r.method() === 'POST'
    );
    await tile.click();
    const body = (await chatReq).postDataJSON() as { state?: { bannerDataUrl?: string } };
    const picked = await dims(body.state!.bannerDataUrl!);
    expect({ w: picked.width, h: picked.height }, 'picked banner pixel size').toEqual({
      w: BANNER_TARGET_WIDTH,
      h: BANNER_TARGET_HEIGHT,
    });
  });
}

for (const lang of ['en', 'af', 'zu', 'xh'] as const) {
  test(`(BR2) a banner below the target size is labelled, not upscaled (${lang})`, async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 900 });
    const done = await generateBanners(page, lang, (body) => {
      body.candidateFullSizes[0] = { width: 1536, height: 512 };
    });
    expect(done.candidateFullSizes[0]).toEqual({ width: 1536, height: 512 });
    const notes = page.getByTestId('onboarding-banner-low-res-note');
    await expect(notes).toHaveCount(1);
    const expected = uiString(lang, 'bannerResolutionNote')
      .replace('{actual}', '1536\u00d7512')
      .replace('{target}', `${BANNER_TARGET_WIDTH}\u00d7${BANNER_TARGET_HEIGHT}`);
    await expect(notes).toContainText(expected);
    await expect(page.getByTestId('onboarding-banner-size').first()).toContainText('1536\u00d7512 px');
  });
}
