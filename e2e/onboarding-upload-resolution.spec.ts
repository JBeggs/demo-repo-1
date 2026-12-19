import { test, expect, type Page } from '@playwright/test';
import { copyFileSync } from 'fs';
import path from 'path';
import { createHash } from 'crypto';
import sharp from 'sharp';

const launched = path.join(__dirname, 'fixtures', 'site-config.json');
const unlaunched = path.join(__dirname, 'fixtures', 'site-config-unlaunched.json');
const rootConfig = path.join(__dirname, '..', 'site-config.json');

test.beforeEach(() => {
  copyFileSync(unlaunched, rootConfig);
});
test.afterEach(() => {
  copyFileSync(launched, rootConfig);
});

const skip = {
  target_customers: true,
  tone: true,
  usp: true,
  service_area: true,
  hours: true,
  social: true,
  cta: true,
};

function seedState() {
  return {
    phase: 'logo',
    brandingStep: 'logo_intro',
    chatLanguage: 'en',
    billingPlanId: 'free',
    email: 'owner-upload@test.co.za',
    password: 'secret12',
    firstName: 'Sam',
    lastName: 'Tester',
    companyName: 'Harbor Cafe',
    whatYouSell: 'Coffee and pastries',
    brandColor: '#0d9488',
    description: 'Cozy cafe',
    headerVariant: 'centered',
    footerVariant: 'standard',
    brandColorsConfirmed: true,
    addressLine: '1 Main Rd',
    contactEmail: 'shop@test.co.za',
    contactPhoneSkipped: true,
    products: [],
    contextSkipped: skip,
    siteMode: 'commerce',
  };
}

async function ownerPhoto(width: number, height: number): Promise<Buffer> {
  const raw = Buffer.alloc(width * height * 3);
  let seed = 11;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      seed = (seed * 1103515245 + 12345) & 0x7fffffff;
      const n = (seed >> 16) % 20;
      const i = (y * width + x) * 3;
      raw[i] = Math.min(255, Math.floor((x / width) * 210) + n);
      raw[i + 1] = Math.min(255, Math.floor((y / height) * 190) + n);
      raw[i + 2] = 80 + n;
    }
  }
  return sharp(raw, { raw: { width, height, channels: 3 } }).jpeg({ quality: 92 }).toBuffer();
}

const sha = (b: Buffer) => createHash('sha256').update(b).digest('hex');

async function describeDataUrl(value: string | undefined) {
  if (!value || !value.startsWith('data:')) return { present: false as const, value };
  const buf = Buffer.from(value.split(',')[1], 'base64');
  const meta = await sharp(buf).metadata();
  return { present: true as const, width: meta.width, height: meta.height, sha: sha(buf) };
}

const phaseOf = (page: Page) =>
  page.evaluate(
    () => JSON.parse(localStorage.getItem('sitebuilder_onboarding_progress_v1') || '{}').state?.phase || 'none'
  );

async function sendChat(page: Page, text: string) {
  await page.locator('textarea').first().fill(text);
  await page.getByRole('button', { name: /send message/i }).click();
  await page.waitForTimeout(1200);
}

async function openSeeded(page: Page) {
  await page.goto('/api/onboarding/progress');
  const state = seedState();
  await page.request.put('/api/onboarding/progress', { data: { state, messages: [], screen: 'chat' } });
  await page.evaluate(
    (p) => {
      localStorage.clear();
      localStorage.setItem('sb_walkthrough_v1', JSON.stringify({ exit: 'skipped', at: 'e2e' }));
      localStorage.setItem('sitebuilder_onboarding_progress_v1', JSON.stringify(p));
    },
    { version: 1, updatedAt: Date.now(), revision: 1, state, messages: [], screen: 'chat' }
  );
  await page.goto('/');
  await page.getByTestId('onboarding-progress-hydrated').waitFor({ state: 'attached', timeout: 60_000 });
}

async function driveToReviewAndLaunch(page: Page) {
  for (let i = 0; i < 40; i++) {
    const ph = await phaseOf(page);
    if (ph === 'optional_extras' || ph === 'feature_consent' || ph === 'open_chat') break;
    if (ph === 'page_content') {
      await sendChat(page, 'Skip');
      continue;
    }
    if (ph === 'products') {
      const stp = await page.evaluate(
        () => JSON.parse(localStorage.getItem('sitebuilder_onboarding_progress_v1')).state?.productCollectStep
      );
      if (!stp || stp === 'intro') await sendChat(page, 'E2E Loaf');
      else if (stp === 'price') await sendChat(page, '45');
      else if (stp === 'description' || stp === 'description_confirm') await sendChat(page, 'Fresh loaf baked daily.');
      else if (stp === 'category') await sendChat(page, 'Skip');
      else if (stp === 'photo')
        await sendChat(
          page,
          'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg=='
        );
      else if (stp === 'stock') await sendChat(page, '10');
      else if (stp === 'after_item') await sendChat(page, 'Done adding products');
      else await sendChat(page, 'Skip');
      continue;
    }
    if (ph === 'layout') {
      const use = page.getByRole('button', { name: /use this layout/i });
      if (await use.isVisible().catch(() => false)) {
        await use.click();
        await page.waitForTimeout(1500);
      } else {
        await sendChat(page, 'layout:continue');
      }
      continue;
    }
    await page.waitForTimeout(800);
  }
  for (let i = 0; i < 4; i++) {
    const ph = await phaseOf(page);
    if (ph !== 'optional_extras' && ph !== 'feature_consent') break;
    const sk = page.getByRole('button', { name: /skip for now/i });
    if (await sk.isVisible().catch(() => false)) {
      await sk.click();
      await page.waitForTimeout(1500);
    }
  }
  const check = page.getByRole('button', { name: /check my answers/i });
  if (await check.first().isVisible().catch(() => false)) {
    await check.first().click();
    const cont = page.getByRole('button', { name: /continue to review/i });
    await expect(cont).toBeVisible({ timeout: 120_000 });
    await expect(cont).toBeEnabled({ timeout: 120_000 });
    await page.waitForTimeout(3000);
    await cont.click();
  }
  const review = page.getByTestId('onboarding-review-panel');
  await expect(review).toBeVisible({ timeout: 120_000 });
  await review.getByText('Account', { exact: true }).first().click();
  const pw = page.locator('#review-owner-password');
  if (!(await pw.inputValue())) await pw.fill('secret12');
  const confirmP = page.waitForResponse(
    (r) => r.url().includes('/api/onboarding/confirm') && r.request().method() === 'POST',
    { timeout: 180_000 }
  );
  await page.getByRole('button', { name: /launch my site/i }).click();
  const confirm = await confirmP;
  expect(confirm.status(), 'launch confirm status').toBe(200);
  return confirm.request().postDataJSON() as {
    state?: { bannerDataUrl?: string; logoDataUrl?: string };
  };
}

for (const [bannerSize, logoSize] of [
  [
    [3000, 1200],
    [4000, 3000],
  ],
  [
    [4000, 3000],
    [3000, 1200],
  ],
] as const) {
  test(`(UP1) uploaded banner ${bannerSize.join('x')} and logo ${logoSize.join('x')} reach launch unchanged, also after a reload`, async ({
    page,
  }) => {
    test.setTimeout(300_000);
    await page.setViewportSize({ width: 1280, height: 900 });
    const banner = await ownerPhoto(bannerSize[0], bannerSize[1]);
    const logo = await ownerPhoto(logoSize[0], logoSize[1]);

    await openSeeded(page);
    await page.locator('input[type=file]').nth(0).setInputFiles({ name: 'logo.jpg', mimeType: 'image/jpeg', buffer: logo });
    await expect.poll(() => phaseOf(page), { timeout: 60_000 }).toBe('logo');
    await page.waitForTimeout(1500);
    await page.locator('input[type=file]').nth(2).setInputFiles({ name: 'banner.jpg', mimeType: 'image/jpeg', buffer: banner });
    await expect.poll(() => phaseOf(page), { timeout: 60_000 }).toBe('layout');

    // Reload: the uploaded images must come back from browser storage at full size.
    await page.reload();
    await page.getByTestId('onboarding-progress-hydrated').waitFor({ state: 'attached', timeout: 60_000 });
    await page.waitForTimeout(1500);

    const body = await driveToReviewAndLaunch(page);
    const b = await describeDataUrl(body.state?.bannerDataUrl);
    const l = await describeDataUrl(body.state?.logoDataUrl);
    expect(b.present, 'launch request contains the uploaded banner').toBe(true);
    expect(l.present, 'launch request contains the uploaded logo').toBe(true);
    if (b.present) {
      expect([b.width, b.height], 'banner pixel size at launch').toEqual([bannerSize[0], bannerSize[1]]);
      expect(b.sha, 'banner bytes identical to the uploaded file').toBe(sha(banner));
    }
    if (l.present) {
      expect([l.width, l.height], 'logo pixel size at launch').toEqual([logoSize[0], logoSize[1]]);
      expect(l.sha, 'logo bytes identical to the uploaded file').toBe(sha(logo));
    }
  });
}
