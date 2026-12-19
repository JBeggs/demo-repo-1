import { test, expect, type Page } from '@playwright/test';
import { copyFileSync } from 'fs';
import path from 'path';
import {
  BRAND_COLORS_CONTINUE,
  LAYOUT_CONTINUE,
} from '../src/lib/onboarding/brand-colors-protocol';
import { gotoOnboardingHome } from './helpers/onboarding-progress';
import { readWizardPhase } from './helpers/wizard-chat';

const launched = path.join(__dirname, 'fixtures', 'site-config.json');
const unlaunched = path.join(__dirname, 'fixtures', 'site-config-unlaunched.json');
const rootConfig = path.join(__dirname, '..', 'site-config.json');

const TINY_PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
  'base64'
);

test.beforeEach(() => {
  copyFileSync(unlaunched, rootConfig);
});

test.afterEach(() => {
  copyFileSync(launched, rootConfig);
});

async function waitChatReady(page: Page) {
  await page.getByTestId('onboarding-progress-hydrated').waitFor({ timeout: 120_000 });
  await expect(page.getByTestId('onboarding-chat-card')).toBeVisible();
}

async function sendChat(page: Page, text: string) {
  const area = page.locator('textarea').first();
  await expect(area).toBeVisible({ timeout: 30_000 });
  await area.fill(text);
  await page.getByRole('button', { name: /send message/i }).click();
  await waitChatReady(page);
}

async function readProductStep(page: Page): Promise<string | undefined> {
  return page.evaluate(() => {
    const raw = localStorage.getItem('sitebuilder_onboarding_progress_v1');
    if (!raw) return undefined;
    const prog = JSON.parse(raw) as { state?: { productCollectStep?: string } };
    return prog.state?.productCollectStep;
  });
}

async function savePassword(page: Page, password: string) {
  const field = page.locator('input[type="password"][autocomplete="new-password"]');
  await expect(field).toBeVisible({ timeout: 30_000 });
  await field.fill(password);
  await page.getByRole('button', { name: /save password/i }).click();
  await expect(field).toHaveCount(0, { timeout: 30_000 });
  await waitChatReady(page);
}

async function driveWizardToReview(page: Page, email: string, password: string) {
  await page.context().clearCookies();
  await page.goto('/');
  await page.evaluate(() => {
    localStorage.clear();
    localStorage.setItem('sb_walkthrough_v1', JSON.stringify({ exit: 'skipped', at: 'e2e' }));
  });
  await gotoOnboardingHome(page);
  await page.getByTestId('onboarding-language-en').click({ force: true });
  await page.getByTestId('onboarding-selectable-plans').waitFor({ timeout: 60_000 });
  const freePlan = page.getByTestId('onboarding-plan-card-free');
  await freePlan.scrollIntoViewIfNeeded();
  await freePlan.click({ force: true });
  await waitChatReady(page);

  for (let i = 0; i < 200; i++) {
    const phase = await readWizardPhase(page);
    if (phase === 'review' || phase === 'open_chat') break;

    if (phase === 'account_email') {
      await sendChat(page, email);
      continue;
    }
    if (phase === 'account_names') {
      // First name and surname are two separate questions.
      await sendChat(page, 'Sam');
      await sendChat(page, 'Tester');
      continue;
    }
    if (phase === 'account_password') {
      await savePassword(page, password);
      continue;
    }
    if (phase === 'company_name') {
      await sendChat(page, 'test');
      continue;
    }
    if (phase === 'what_you_sell') {
      await sendChat(page, 'Artisan bread');
      continue;
    }
    if (phase === 'business_context') {
      await sendChat(page, 'Skip');
      continue;
    }
    if (phase === 'address') {
      const online = page.getByRole('button', { name: /online only/i });
      if (await online.isVisible().catch(() => false)) {
        await online.click();
        await waitChatReady(page);
      } else {
        await sendChat(page, 'Online only, no street address');
      }
      continue;
    }
    if (phase === 'contact') {
      await sendChat(page, '0827000123');
      continue;
    }
    if (phase === 'brand_colors') {
      const picker = page.getByTestId('onboarding-color-picker-panel');
      if (await picker.isVisible().catch(() => false)) {
        await picker.getByRole('button', { name: /continue|use these colours/i }).first().click();
        await waitChatReady(page);
      } else {
        await sendChat(page, BRAND_COLORS_CONTINUE);
      }
      continue;
    }
    if (phase === 'logo') {
      await sendChat(page, 'Skip logo for now');
      continue;
    }
    if (phase === 'layout') {
      const useLayout = page.getByRole('button', { name: /use this layout/i });
      if (await useLayout.isVisible().catch(() => false)) {
        await useLayout.click();
        await waitChatReady(page);
      } else {
        const layoutConfirmed = await page.evaluate(() => {
          const raw = localStorage.getItem('sitebuilder_onboarding_progress_v1');
          if (!raw) return false;
          const prog = JSON.parse(raw) as { state?: { layoutConfirmed?: boolean } };
          return Boolean(prog.state?.layoutConfirmed);
        });
        if (layoutConfirmed) {
          await sendChat(page, LAYOUT_CONTINUE);
        }
      }
      continue;
    }
    if (phase === 'page_content') {
      await sendChat(page, 'Skip');
      continue;
    }
    if (phase === 'products') {
      const step = await readProductStep(page);
      if (!step || step === 'intro') {
        await sendChat(page, 'E2E Loaf');
      } else if (step === 'price') {
        await sendChat(page, '45');
      } else if (step === 'description' || step === 'description_confirm') {
        await sendChat(page, 'Fresh loaf baked daily.');
      } else if (step === 'category') {
        await sendChat(page, 'Skip');
      } else if (step === 'photo') {
        const dataUrl = `data:image/png;base64,${TINY_PNG.toString('base64')}`;
        await sendChat(page, dataUrl);
      } else if (step === 'stock') {
        await sendChat(page, '10');
      } else if (step === 'after_item') {
        await sendChat(page, 'Done adding products');
      } else {
        await sendChat(page, 'Skip');
      }
      continue;
    }
    if (phase === 'optional_extras' || phase === 'feature_consent') {
      await page.getByRole('button', { name: /skip for now/i }).click();
      await waitChatReady(page);
      continue;
    }
    await page.waitForTimeout(400);
  }

  await expect
    .poll(async () => readWizardPhase(page), { timeout: 240_000 })
    .toMatch(/open_chat|review/);
}

async function finishAnswerReviewGate(page: Page) {
  const reviewPanel = page.getByTestId('onboarding-review-panel');
  if (await reviewPanel.isVisible().catch(() => false)) {
    return;
  }
  const scroll = page.getByTestId('onboarding-messages-scroll');
  if (await scroll.count()) {
    await scroll.evaluate((el) => {
      el.scrollTop = el.scrollHeight;
    });
  }
  // Desktop: sidebar "Check my answers" (hidden below lg). Mobile: visible CTA or chat quick reply.
  const check = page.getByRole('button', { name: /check my answers/i });
  const backToReview = page
    .getByRole('button', { name: /^(back|jump) to review panel$/i })
    .last();
  await expect(check.or(backToReview).first()).toBeVisible({ timeout: 60_000 });
  const entry = (await check.isVisible().catch(() => false)) ? check : backToReview;
  await entry.scrollIntoViewIfNeeded();
  let answerReviewPosts = 0;
  const countAnswerReview = (req: import('@playwright/test').Request) => {
    if (req.method() === 'POST' && new URL(req.url()).pathname === '/api/onboarding/answer-review') {
      answerReviewPosts += 1;
    }
  };
  page.on('request', countAnswerReview);
  await entry.click();
  const answerPanel = page.getByTestId('onboarding-answer-review-panel');
  await expect(answerPanel.or(reviewPanel).first()).toBeVisible({ timeout: 120_000 });
  if (await answerPanel.isVisible().catch(() => false)) {
    await expect(page.getByRole('button', { name: /continue to review/i })).toBeEnabled({
      timeout: 120_000,
    });
    await page.waitForTimeout(3_000);
    expect(answerReviewPosts, 'answer review must send exactly one POST per open').toBe(1);
  }
  page.off('request', countAnswerReview);
  console.log(
    '[W4] after review entry: answerPanel=',
    await answerPanel.isVisible(),
    'reviewPanel=',
    await reviewPanel.isVisible()
  );
  if (await reviewPanel.isVisible().catch(() => false)) {
    return;
  }
  const suggestedCells = page.locator('dd');
  const suggestedCount = await suggestedCells.count();
  for (let i = 0; i < suggestedCount; i++) {
    const text = (await suggestedCells.nth(i).textContent())?.trim() || '';
    expect(text).not.toContain('[object Object]');
  }
  const accept = page.getByRole('button', { name: /^accept$/i }).first();
  if (await accept.isVisible({ timeout: 15_000 }).catch(() => false)) {
    await accept.click();
    const suggested = page.locator('dd').filter({ hasText: /quality widgets/i }).first();
    await expect(suggested).toBeVisible({ timeout: 10_000 });
    expect((await suggested.textContent())?.trim() || '').not.toContain('[object Object]');
  }
  await page.getByRole('button', { name: /continue to review/i }).click();
  await expect(reviewPanel).toBeVisible({ timeout: 120_000 });
}

for (const vp of [
  { width: 1280, height: 900 },
  { width: 375, height: 812 },
] as const) {
  test(`(W4) real wizard UI through launch @ ${vp.width}px`, async ({ page }) => {
    test.setTimeout(240_000);
    await page.setViewportSize(vp);

    const email = `wizard-${Date.now()}@e2e.test`;
    const password = 'WizardPass1234';

    await driveWizardToReview(page, email, password);
    await finishAnswerReviewGate(page);

    const reviewPanel = page.getByTestId('onboarding-review-panel');
    const persisted = await page.evaluate(() => {
      const raw = localStorage.getItem('sitebuilder_onboarding_progress_v1');
      const j = raw ? JSON.parse(raw) : null;
      return {
        completed: Boolean(j?.state?.answerReview?.completed),
        whatYouSell: j?.state?.whatYouSell ?? null,
      };
    });
    expect(persisted.completed, 'answerReview.completed persisted after Continue to review').toBe(true);
    await page.reload();
    await expect(reviewPanel).toBeVisible({ timeout: 120_000 });
    await expect(page.getByRole('button', { name: /launch my site/i })).toBeVisible();
    await expect(page.getByTestId('onboarding-review-check-answers')).toHaveCount(0);
    await reviewPanel.getByText('Account', { exact: true }).first().click();
    const pwField = page.locator('#review-owner-password');
    if (!(await pwField.inputValue())) await pwField.fill(password);

    await reviewPanel.getByText('Business', { exact: true }).first().click();
    const firstText = reviewPanel.locator('input[type="text"], textarea').first();
    await firstText.fill(`${await firstText.inputValue()} edited`);
    const recheck = page.getByTestId('onboarding-review-check-answers');
    await expect(recheck).toBeVisible();
    await expect(page.getByRole('button', { name: /launch my site/i })).toHaveCount(0);
    await recheck.click();
    await expect(page.getByTestId('onboarding-answer-review-panel')).toBeVisible({ timeout: 60_000 });
    await expect(page.getByRole('button', { name: /continue to review/i })).toBeEnabled({ timeout: 60_000 });
    await page.getByRole('button', { name: /continue to review/i }).click();
    await expect(reviewPanel).toBeVisible({ timeout: 60_000 });

    let confirmText = '';
    const confirmResPromise = page.waitForResponse(async (res) => {
      if (!res.url().includes('/api/onboarding/confirm') || res.request().method() !== 'POST') {
        return false;
      }
      confirmText = await res.text();
      return true;
    });
    await page.getByRole('button', { name: /launch my site/i }).click();
    const confirmRes = await confirmResPromise;
    const confirmReq = confirmRes.request();
    console.log('[W4] confirm response', vp.width, confirmRes?.status(), confirmText.slice(0, 200));
    expect(confirmText).not.toContain('answer_review_required');
    expect(confirmRes?.status()).toBe(200);
    const body = confirmReq.postDataJSON() as {
      state?: {
        password?: string;
        accessToken?: string;
        products?: { imageDataUrl?: string }[];
      };
    };
    const launchPassword = body.state?.password?.trim();
    const launchToken = body.state?.accessToken?.trim();
    expect(launchPassword || launchToken).toBeTruthy();
    const imageUrl = body.state?.products?.[0]?.imageDataUrl || '';
    expect(imageUrl).toMatch(/^data:image\//);
    expect(imageUrl).not.toContain('[stored-in-browser]');
  });
}