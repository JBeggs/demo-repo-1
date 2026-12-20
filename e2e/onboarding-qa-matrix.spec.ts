import { test, expect } from '@playwright/test';
import { copyFileSync, readFileSync, writeFileSync } from 'fs';
import path from 'path';
import { gotoOnboardingHome } from './helpers/onboarding-progress';
import {
  assertNoZuEnglishLeaks,
  expectMinTapBox,
  putWizardProgress,
  readWizardPhase,
  wizardChatTurn,
} from './helpers/wizard-chat';

const launched = path.join(__dirname, 'fixtures', 'site-config.json');
const unlaunched = path.join(__dirname, 'fixtures', 'site-config-unlaunched.json');
const rootConfig = path.join(__dirname, '..', 'site-config.json');

const viewports = [
  { width: 1280, height: 900 },
  { width: 375, height: 800 },
  { width: 320, height: 800 },
] as const;

test.afterEach(() => {
  copyFileSync(launched, rootConfig);
});

async function selectLanguage(page: import('@playwright/test').Page, lang: 'en' | 'zu') {
  await expect(page.getByTestId('onboarding-progress-hydrated')).toBeAttached({ timeout: 60_000 });
  await expect(page.getByText(/Welcome|Siyakwamukela/i)).toBeVisible({ timeout: 30_000 });
  await page.getByTestId(`onboarding-language-${lang}`).click({ timeout: 30_000 });
  await expect(page.getByTestId('onboarding-selectable-plans')).toBeVisible({ timeout: 30_000 });
  await page.waitForFunction(
    (code) => {
      const raw = localStorage.getItem('sitebuilder_onboarding_progress_v1');
      if (!raw) return false;
      const prog = JSON.parse(raw) as { state?: { chatLanguage?: string; phase?: string } };
      return prog.state?.chatLanguage === code && prog.state?.phase !== 'language';
    },
    lang,
    { timeout: 30_000 }
  );
}

async function sendComposer(page: import('@playwright/test').Page, text: string, lang: 'en' | 'zu') {
  const area = page.locator('textarea').first();
  await expect(area).toBeVisible({ timeout: 30_000 });
  await area.fill(text);
  const sendAria =
    lang === 'zu' ? /thumela umlayezo/i : lang === 'af' ? /stuur boodskap/i : /send message/i;
  await page.getByRole('button', { name: sendAria }).click();
  await expect(page.locator('[data-testid="onboarding-chat-card"]')).toBeVisible();
  await page.waitForTimeout(800);
}

async function saveOwnerPassword(page: import('@playwright/test').Page, password: string) {
  const field = page.locator('input[type="password"][autocomplete="new-password"]');
  await expect(field).toBeVisible({ timeout: 30_000 });
  await field.fill(password);
  await page
    .getByRole('button', { name: /save password|londoloza iphasiwedi|stoor wagwoord/i })
    .click();
  await expect(field).toHaveCount(0, { timeout: 20_000 });
}

async function driveWizardToLaunchBoundary(
  page: import('@playwright/test').Page,
  lang: 'en' | 'zu'
) {
  const email = `qa-${lang}-${Date.now()}@e2e.test`;
  const password = 'E2eWizardPass1!';
  await selectLanguage(page, lang);
  await expect(page.getByTestId('onboarding-selectable-plans')).toBeVisible({ timeout: 30_000 });
  await page.getByTestId('onboarding-plan-card-free').click();
  await putWizardProgress(page, {
    state: {
      phase: 'account_password',
      chatLanguage: lang,
      billingPlanId: 'free',
      email,
      firstName: 'Sam',
      lastName: 'Tester',
    },
    messages: [],
    screen: 'chat',
  });
  await saveOwnerPassword(page, password);
  await page.reload();
  await gotoOnboardingHome(page);
  await expect(page.locator('input[autocomplete="new-password"]')).toHaveCount(0, {
    timeout: 20_000,
  });

  const nearLaunch = {
    phase: 'review',
    chatLanguage: lang,
    billingPlanId: 'free',
    email,
    firstName: 'Sam',
    lastName: 'Tester',
    companyName: lang === 'zu' ? 'Ibhizinisi le-QA' : 'QA Bakery',
    whatYouSell: lang === 'zu' ? 'Ukudla' : 'Groceries',
    contextSkipped: {
      target_customers: true,
      tone: true,
      usp: true,
      service_area: true,
      hours: true,
      social: true,
      cta: true,
    },
    addressLine: 'Online only — no street address',
    addressParts: { onlineOnly: true },
    contactEmail: email,
    contactPhoneSkipped: true,
    brandColor: '#4F46E5',
    secondaryColor: '#818CF8',
    brandColorsConfirmed: true,
    layout: 'modern',
    layoutConfirmed: true,
    headerVariant: 'balanced',
    footerVariant: 'standard',
    pageContentSkipped: { about: true, contact: true, shop: true },
    productsSkipped: true,
    siteMode: 'commerce',
    optionalExtrasCompleted: true,
    featureConsent: { storefront_cookie_notice: true },
    answerReview: { completed: true },
  };
  await putWizardProgress(page, {
    state: nearLaunch,
    messages: [],
    screen: 'review',
  });
  if (lang === 'zu') {
    await page.getByTestId('onboarding-review-tab-plan').click();
    await assertNoZuEnglishLeaks(page);
  }

  await expect(page.getByRole('button', { name: /launch my site|qalisa isayithi yami/i })).toBeVisible({
    timeout: 60_000,
  });
}

for (const lang of ['en', 'zu'] as const) {
  for (const vp of viewports) {
    test(`(QA-M) wizard ${lang} @ ${vp.width}px through launch step`, async ({ page }) => {
      test.setTimeout(120_000);
      copyFileSync(unlaunched, rootConfig);
      await page.setViewportSize(vp);
      await page.goto('/');
      await page.evaluate(() => localStorage.removeItem('sitebuilder_onboarding_progress_v1'));
      await gotoOnboardingHome(page);

      await driveWizardToLaunchBoundary(page, lang);

      if (lang === 'zu') {
        await page.getByTestId('onboarding-review-tab-features').click();
        await assertNoZuEnglishLeaks(page);
        await expect(page.getByText(/R0\/month/i)).toHaveCount(0);
        // Retest7: the upgrade link in the Features tab must be a tap target of at least 24px.
        const upgradeLinks = page.locator('a[href*="upgrade"]');
        const linkCount = await upgradeLinks.count();
        expect(linkCount, 'features tab shows an upgrade link').toBeGreaterThan(0);
        for (let i = 0; i < linkCount; i++) {
          const box = await upgradeLinks.nth(i).boundingBox();
          expect(box!.height, 'upgrade link tap target height').toBeGreaterThanOrEqual(24);
        }
      }

    });
  }
}

test('(QA-M) storefront html lang, checkout unit×qty, cart slug, owner login', async ({
  page,
  request,
}) => {
  const cfg = JSON.parse(readFileSync(rootConfig, 'utf8')) as Record<string, unknown>;
  cfg.preferredLanguage = 'zu';
  writeFileSync(rootConfig, JSON.stringify(cfg, null, 2));

  await page.goto('/');
  await expect(page.locator('html')).toHaveAttribute('lang', 'zu');

  const companyId = '00000000-0000-4000-8000-000000000101';
  const productId = '00000000-0000-4000-8000-000000000301';
  const session = await request.post('/api/store/cart/session');
  expect(session.status()).toBe(201);
  const { guest_cart_token: guestToken } = (await session.json()) as {
    guest_cart_token: string;
  };
  await page.addInitScript(
    ({ token, id }) => {
      localStorage.setItem(`store_guest_cart_token_${id}`, token);
    },
    { token: guestToken, id: companyId }
  );
  const add = await request.post('/api/store/cart/items', {
    headers: { 'x-guest-cart-token': guestToken },
    data: { product_id: productId, quantity: 2 },
  });
  expect(add.status()).toBe(200);

  await page.goto('/checkout');
  await expect(page.getByText(/×\s*2/)).toBeVisible({ timeout: 30_000 });

  await page.goto('/shop');
  const cartLink = page.getByRole('link', { name: /Sourdough/i }).first();
  await expect(cartLink).toHaveAttribute('href', /\/shop\/sourdough-loaf/);

  await page.goto('/login?next=%2Fowner');
  await expect(page.getByRole('heading', { name: /owner account/i })).toBeVisible();
  await expect(page.getByText(/shopper account/i)).not.toBeVisible();
});

test('(QA-M) tap targets at least 24×24px', async ({ page }) => {
  copyFileSync(launched, rootConfig);
  await page.goto('/');
  await page.getByRole('link', { name: /Privacy/i }).first().click().catch(() => {});
  await page.goto('/');
  const footerLink = page.locator('footer a').first();
  await expect(footerLink).toBeVisible({ timeout: 30_000 });
  await expectMinTapBox(page, footerLink, 'footer link');

  await page.goto('/');
  const dismiss = page.getByTestId('storefront-announcement-dismiss');
  if (await dismiss.isVisible().catch(() => false)) {
    await expectMinTapBox(page, dismiss, 'announcement dismiss');
  }

  const companyId = '00000000-0000-4000-8000-000000000101';
  const productId = '00000000-0000-4000-8000-000000000301';
  const session = await page.request.post('/api/store/cart/session');
  expect(session.status()).toBe(201);
  const { guest_cart_token: guestToken } = (await session.json()) as {
    guest_cart_token: string;
  };
  await page.addInitScript(
    ({ token, id }) => {
      localStorage.setItem(`store_guest_cart_token_${id}`, token);
    },
    { token: guestToken, id: companyId }
  );
  await page.request.post('/api/store/cart/items', {
    headers: { 'x-guest-cart-token': guestToken },
    data: { product_id: productId, quantity: 1 },
  });
  await page.goto('/checkout');
  const deliveryRadio = page.locator('input[type="radio"][name="delivery"]').first();
  await expect(deliveryRadio).toBeVisible({ timeout: 30_000 });
  const radioBox = await deliveryRadio.boundingBox();
  expect(radioBox).toBeTruthy();
  if (radioBox) {
    expect(radioBox.width).toBeGreaterThanOrEqual(24);
    expect(radioBox.height).toBeGreaterThanOrEqual(24);
  }

  copyFileSync(unlaunched, rootConfig);
  await page.goto('/');
  await page.evaluate(() => {
    localStorage.clear();
    localStorage.setItem('sb_walkthrough_v1', JSON.stringify({ exit: 'skipped', at: 'e2e' }));
  });
  await putWizardProgress(page, {
    state: {
      phase: 'brand_colors',
      chatLanguage: 'en',
      billingPlanId: 'free',
      email: 'colour@e2e.test',
      companyName: 'Colour QA',
      whatYouSell: 'Paint',
    },
    messages: [],
    screen: 'chat',
  });
  await page.getByTestId('onboarding-color-picker-panel').waitFor({ timeout: 30_000 });
  const custom = page.getByRole('button', { name: /custom colour/i });
  await expectMinTapBox(page, custom, 'custom colours');

  await page.goto('/login');
  await expectMinTapBox(
    page,
    page.getByRole('link', { name: /Forgot password/i }),
    'forgot password'
  );
  await expectMinTapBox(
    page,
    page.getByRole('link', { name: /Create an account/i }),
    'create account'
  );
});