import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { copyFileSync, readFileSync, writeFileSync } from 'fs';
import path from 'path';
import { WALKTHROUGH_COPY_EN, wtString } from '../src/lib/i18n/walkthrough-copy';
import { uiString } from '../src/lib/i18n/onboarding-ui';

/**
 * First-visit walkthrough before the chat wizard (sb_walkthrough_v1).
 * Runs in the mock suite and against the real 3pillars backend
 * (e2e/playwright.walkthrough-real.config.ts).
 */
test.use({ storageState: { cookies: [], origins: [] } });

const ROOT = path.join(__dirname, '..');
const rootConfig = path.join(ROOT, 'site-config.json');
const unlaunched = path.join(__dirname, 'fixtures', 'site-config-unlaunched.json');
const launchedFixture = path.join(
  __dirname,
  'fixtures',
  process.env.WALKTHROUGH_LAUNCHED_FIXTURE || 'site-config.json'
);
const KEY = 'sb_walkthrough_v1';
const LANGS = ['en', 'af', 'zu', 'xh'] as const;
const STEPS = ['assistant', 'need', 'pricing', 'launch'] as const;
const SHOTS = process.env.WALKTHROUGH_SHOTS_DIR;

let backup = '';
test.beforeAll(() => {
  backup = readFileSync(rootConfig, 'utf8');
});
test.afterAll(() => {
  writeFileSync(rootConfig, backup);
});
test.beforeEach(() => {
  copyFileSync(unlaunched, rootConfig);
});

const walkthrough = (page: Page) => page.getByTestId('first-visit-walkthrough');
const wizardCard = (page: Page) => page.getByTestId('onboarding-chat-card');
const flag = (page: Page) => page.evaluate((k) => window.localStorage.getItem(k), KEY);

async function openFresh(page: Page) {
  await page.goto('/');
  await expect(walkthrough(page)).toBeVisible();
  await expect(walkthrough(page)).toHaveAttribute('data-mode', 'first-visit');
}

async function goToStep(page: Page, step: (typeof STEPS)[number]) {
  while ((await walkthrough(page).getAttribute('data-step')) !== step) {
    await page.getByTestId('walkthrough-next').click();
  }
}

/** English sentences (placeholders stripped) that must not appear in another language. */
function englishFragments(): string[] {
  const out: string[] = [];
  for (const value of Object.values(WALKTHROUGH_COPY_EN)) {
    for (const part of value.split(/\{[a-zA-Z]+\}/)) {
      const p = part.trim().replace(/^[.,:()]+|[.,:()]+$/g, '').trim();
      if (p.split(/\s+/).length >= 2) out.push(p);
    }
  }
  return out;
}

test.describe('first-visit walkthrough', () => {
  test('shows on first visit instead of the wizard; Next moves focus to the new heading', async ({ page }) => {
    await openFresh(page);
    await expect(wizardCard(page)).toHaveCount(0);
    await expect(page.getByTestId('walkthrough-step-counter')).toHaveText('Step 1 of 4');
    await expect(page.getByTestId('walkthrough-back')).toHaveCount(0);
    await page.getByTestId('walkthrough-next').click();
    await expect(page.getByTestId('walkthrough-step-counter')).toHaveText('Step 2 of 4');
    await expect(page.getByTestId('walkthrough-heading')).toBeFocused();
    await page.getByTestId('walkthrough-back').click();
    await expect(walkthrough(page)).toHaveAttribute('data-step', 'assistant');
    expect(await flag(page)).toBeNull();
  });

  test('Skip opens the wizard and persists across reloads', async ({ page }) => {
    await openFresh(page);
    await page.getByTestId('walkthrough-skip').click();
    await expect(walkthrough(page)).toHaveCount(0);
    await expect(wizardCard(page)).toBeVisible();
    expect(JSON.parse((await flag(page)) as string).exit).toBe('skipped');
    await page.reload();
    await expect(wizardCard(page)).toBeVisible();
    await expect(walkthrough(page)).toHaveCount(0);
    await page.reload();
    await expect(wizardCard(page)).toBeVisible();
    await expect(walkthrough(page)).toHaveCount(0);
  });

  test('finishing opens the wizard and persists across reloads', async ({ page }) => {
    await openFresh(page);
    await goToStep(page, 'launch');
    await page.getByTestId('walkthrough-finish').click();
    await expect(wizardCard(page)).toBeVisible();
    expect(JSON.parse((await flag(page)) as string).exit).toBe('completed');
    await page.reload();
    await expect(wizardCard(page)).toBeVisible();
    await expect(walkthrough(page)).toHaveCount(0);
  });

  test('"How it works" reopens it over the wizard and closes back to it', async ({ page }) => {
    await openFresh(page);
    await page.getByTestId('walkthrough-skip').click();
    await expect(wizardCard(page)).toBeVisible();
    const before = await flag(page);
    await page.getByTestId('walkthrough-reopen').click();
    await expect(walkthrough(page)).toHaveAttribute('data-mode', 'reopen');
    await expect(wizardCard(page)).toBeHidden();
    await goToStep(page, 'launch');
    await page.getByTestId('walkthrough-finish').click();
    await expect(walkthrough(page)).toHaveCount(0);
    await expect(wizardCard(page)).toBeVisible();
    await expect(page.getByTestId('walkthrough-reopen')).toBeFocused();
    expect(await flag(page)).toBe(before);
    await page.getByTestId('walkthrough-reopen').click();
    await page.getByTestId('walkthrough-skip').click();
    await expect(wizardCard(page)).toBeVisible();
  });

  test('/how-pricing-works opens at pricing and never touches the flag', async ({ page }) => {
    await page.goto('/how-pricing-works');
    await expect(walkthrough(page)).toHaveAttribute('data-mode', 'page');
    await expect(walkthrough(page)).toHaveAttribute('data-step', 'pricing');
    await expect(page.getByTestId('walkthrough-pricing-lead')).toContainText('R0 to build and launch, R49 a month');
    await page.getByTestId('walkthrough-next').click();
    await page.getByTestId('walkthrough-finish').click();
    await expect(page).toHaveURL(/\/$/);
    expect(await flag(page)).toBeNull();
    await expect(walkthrough(page)).toHaveAttribute('data-mode', 'first-visit');
  });

  test('plan preview and monthly bill follow the chosen plan (keyboard)', async ({ page }) => {
    await openFresh(page);
    await goToStep(page, 'pricing');
    await expect(page.getByTestId('walkthrough-bill-total')).toHaveText('R49');
    await expect(page.getByTestId('walkthrough-preview-address')).toHaveText('yourbusiness.vercel.app');
    await expect(page.getByTestId('walkthrough-preview-cta')).toHaveText('Order on WhatsApp');
    await page.getByTestId('walkthrough-business-name').fill('Happy Hen Farm');
    await expect(page.getByTestId('walkthrough-preview-address')).toHaveText('happyhenfarm.vercel.app');
    await page.getByRole('radio', { name: /Free/ }).focus();
    await page.keyboard.press('ArrowRight');
    await expect(page.getByRole('radio', { name: /Start/ })).toBeChecked();
    await expect(page.getByTestId('walkthrough-preview-address')).toHaveText('happyhenfarm.co.za');
    await expect(page.getByTestId('walkthrough-preview-cta')).toHaveText('Pay by card');
    await expect(page.getByTestId('walkthrough-bill-total')).toHaveText('R99');
    await page.getByTestId('walkthrough-plan-grow').click();
    await expect(page.getByTestId('walkthrough-bill-total')).toHaveText('R249');
    await expect(page.getByTestId('walkthrough-preview')).toContainText('Book a time');
    await page.getByTestId('walkthrough-plan-news').click();
    await expect(page.getByTestId('walkthrough-bill-total')).toHaveText('R1 298');
    await expect(page.getByTestId('walkthrough-preview')).toContainText('Top story');
    await expect(page.getByTestId('walkthrough-bill')).toContainText('R12 980 a year');
  });

  for (const lang of LANGS) {
    test(`${lang}: every step renders with no English leaks and passes axe (WCAG 2 AA)`, async ({ page }) => {
      await openFresh(page);
      if (lang !== 'en') await page.getByTestId(`walkthrough-lang-${lang}`).click();
      await expect(walkthrough(page)).toHaveAttribute('lang', lang);
      const fragments = englishFragments();
      for (const step of STEPS) {
        await goToStep(page, step);
        const text = await walkthrough(page).innerText();
        if (lang === 'en') {
          expect(text).toContain('Step ');
        } else {
          const leaks = fragments.filter((f) => text.includes(f));
          expect(leaks, `${lang}/${step} English: ${leaks.join(' | ')}`).toEqual([]);
          for (const word of ['Skip', 'Next', 'Back', 'Step ', 'Site setup assistant', 'Language']) {
            expect(text, `${lang}/${step} contains "${word}"`).not.toContain(word);
          }
          const labels = await walkthrough(page)
            .locator('[aria-label]')
            .evaluateAll((els) => els.map((e) => e.getAttribute('aria-label') || ''));
          const enLabels = labels.filter((l) => /Switch to|Skip this|How the site builder/.test(l));
          expect(enLabels, `${lang}/${step} English aria-labels`).toEqual([]);
        }
        const axe = await new AxeBuilder({ page })
          .include('[data-testid="first-visit-walkthrough"]')
          .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
          .analyze();
        expect(
          axe.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`),
          `${lang}/${step} axe`
        ).toEqual([]);
      }
    });
  }

  for (const vp of [
    { width: 375, height: 667 },
    { width: 390, height: 844 },
    { width: 844, height: 390 },
    { width: 1280, height: 800 },
  ]) {
    test(`${vp.width}x${vp.height}: no horizontal overflow and tap targets >= 24px in every language`, async ({ page }) => {
      await page.setViewportSize(vp);
      await openFresh(page);
      for (const lang of LANGS) {
        await page.getByTestId(`walkthrough-lang-${lang}`).click();
        while ((await walkthrough(page).getAttribute('data-step')) !== 'assistant') {
          await page.getByTestId('walkthrough-back').click();
        }
        for (const step of STEPS) {
          await goToStep(page, step);
          const overflow = await page.evaluate(
            () => document.documentElement.scrollWidth - document.documentElement.clientWidth
          );
          expect(overflow, `${lang}/${step} overflow px`).toBeLessThanOrEqual(0);
          const small = await walkthrough(page)
            .locator('button, a, label[data-testid^="walkthrough-plan-"], input:not([type="radio"])')
            .evaluateAll((els) =>
              els
                .map((e) => {
                  const r = e.getBoundingClientRect();
                  return { t: (e.getAttribute('data-testid') || e.textContent || '').trim(), w: r.width, h: r.height };
                })
                .filter((r) => r.w > 0 && (r.w < 24 || r.h < 24))
            );
          expect(small, `${lang}/${step} small targets`).toEqual([]);
          if (SHOTS && (vp.width === 390 || vp.width === 1280)) {
            await page.screenshot({
              path: path.join(SHOTS, `${lang}-${vp.width}-${STEPS.indexOf(step) + 1}-${step}.png`),
              fullPage: true,
            });
          }
        }
      }
    });
  }

  test('never appears on a launched site (configured: true)', async ({ page }) => {
    copyFileSync(launchedFixture, rootConfig);
    await page.goto('/');
    await expect(page.locator('body')).toBeVisible();
    await page.waitForLoadState('networkidle');
    await expect(walkthrough(page)).toHaveCount(0);
    await expect(page.getByTestId('walkthrough-reopen')).toHaveCount(0);
    const res = await page.goto('/how-pricing-works');
    expect(res?.status()).toBe(404);
    await expect(walkthrough(page)).toHaveCount(0);
  });

  test('isiXhosa storefront: theme toggle label is localized (no "Switch to dark mode")', async ({ page }) => {
    const cfg = JSON.parse(readFileSync(launchedFixture, 'utf8'));
    cfg.preferredLanguage = 'xh';
    cfg.featureConsent = { ...(cfg.featureConsent || {}), storefront_privacy_page: true };
    writeFileSync(rootConfig, JSON.stringify(cfg, null, 2));
    await page.emulateMedia({ colorScheme: 'light' });
    await page.goto('/privacy');
    const toggles = page.locator('button[aria-label="Tshintshela kumodi emnyama"]');
    await expect(toggles.first()).toBeAttached();
    await expect(page.locator('button[aria-label="Switch to dark mode"]')).toHaveCount(0);
    await expect(page.locator('button[aria-label="Switch to light mode"]')).toHaveCount(0);
  });

  // Language picked in the walkthrough is remembered in sb_walkthrough_v1.
  const storedLang = async (page: Page) => {
    const raw = await flag(page);
    return raw ? (JSON.parse(raw).lang ?? null) : null;
  };

  for (const vp of [
    { width: 1280, height: 800 },
    { width: 390, height: 844 },
  ]) {
    for (const lang of ['af', 'zu', 'xh'] as const) {
      test(`${lang} ${vp.width}x${vp.height}: reopen after completing keeps the walkthrough language`, async ({
        page,
      }) => {
        await page.setViewportSize(vp);
        await openFresh(page);
        await page.getByTestId(`walkthrough-lang-${lang}`).click();
        await expect(walkthrough(page)).toHaveAttribute('lang', lang);
        await goToStep(page, 'launch');
        await page.getByTestId('walkthrough-finish').click();
        await expect(wizardCard(page)).toBeVisible();
        expect(await storedLang(page)).toBe(lang);

        // Wizard header/chrome in that language; the wizard still asks its language question
        // (no chat message is sent and no language answer is recorded for it).
        const reopen = page.getByTestId('walkthrough-reopen');
        await expect(reopen).toHaveAttribute('aria-label', wtString(lang, 'reopenAria'));
        await expect(reopen).toHaveAttribute('title', wtString(lang, 'reopen'));
        if (vp.width >= 640) await expect(reopen).toHaveText(wtString(lang, 'reopen'));
        await expect(wizardCard(page)).toContainText(uiString(lang, 'assistantTitle'));
        await expect(
          wizardCard(page).locator(`button[aria-label="${uiString(lang, 'themeToDark')}"]`)
        ).toHaveCount(1);
        await expect(page.getByText(uiString(lang, 'collectedDetails')).first()).toBeAttached();
        await expect(wizardCard(page)).toContainText('Which language would you like for this chat?');
        await expect(page).toHaveTitle(wtString(lang, 'regionLabel'));
        const progress = await page.evaluate(() =>
          window.localStorage.getItem('sitebuilder_onboarding_progress_v1')
        );
        if (progress) expect(JSON.parse(progress).state?.chatLanguage ?? null).toBeNull();

        await page.reload();
        await expect(wizardCard(page)).toBeVisible();
        await expect(reopen).toHaveAttribute('aria-label', wtString(lang, 'reopenAria'));

        await reopen.click();
        await expect(walkthrough(page)).toHaveAttribute('data-mode', 'reopen');
        await expect(walkthrough(page)).toHaveAttribute('lang', lang);
        const fragments = englishFragments();
        for (const step of STEPS) {
          await goToStep(page, step);
          const text = await walkthrough(page).innerText();
          const leaks = fragments.filter((f) => text.includes(f));
          expect(leaks, `${lang}/${step} reopened English: ${leaks.join(' | ')}`).toEqual([]);
          for (const word of ['Back to the builder', 'Next', 'Back', 'Step ', 'Site setup assistant', 'Language']) {
            expect(text, `${lang}/${step} reopened contains "${word}"`).not.toContain(word);
          }
          expect(text).toContain(wtString(lang, 'backToBuilder'));
          expect(text).toContain(wtString(lang, 'languageLabel'));
          const labels = await walkthrough(page)
            .locator('[aria-label]')
            .evaluateAll((els) => els.map((e) => e.getAttribute('aria-label') || ''));
          expect(labels).toContain(uiString(lang, 'themeToDark'));
          expect(labels.filter((l) => /Switch to|How the site builder/.test(l))).toEqual([]);
          const shots = process.env.WALKTHROUGH_SHOTS_DIR;
          if (shots) {
            await page.screenshot({
              path: path.join(shots, `reopen-${lang}-${vp.width}-${STEPS.indexOf(step) + 1}-${step}.png`),
              fullPage: true,
            });
          }
        }
        await page.getByTestId('walkthrough-skip').click();
        await expect(wizardCard(page)).toBeVisible();

        // Changing the language inside the reopened walkthrough is remembered too.
        await reopen.click();
        await page.getByTestId('walkthrough-lang-en').click();
        await page.getByTestId('walkthrough-skip').click();
        await expect(reopen).toHaveAttribute('aria-label', wtString('en', 'reopenAria'));
        expect(await storedLang(page)).toBe('en');
      });
    }
  }

  test('a language answered in the wizard becomes the remembered walkthrough language', async ({ page }) => {
    await openFresh(page);
    await page.getByTestId('walkthrough-lang-af').click();
    await page.getByTestId('walkthrough-skip').click();
    await expect(wizardCard(page)).toBeVisible();
    expect(await storedLang(page)).toBe('af');
    await wizardCard(page).getByRole('button', { name: 'isiXhosa', exact: true }).click();
    await expect(page.getByTestId('walkthrough-reopen')).toHaveAttribute(
      'aria-label',
      wtString('xh', 'reopenAria')
    );
    expect(await storedLang(page)).toBe('xh');
    await page.getByTestId('walkthrough-reopen').click();
    await expect(walkthrough(page)).toHaveAttribute('lang', 'xh');
  });

  test('/how-pricing-works tab title is localized and follows the remembered language', async ({ page }) => {
    await page.goto('/how-pricing-works');
    await expect(walkthrough(page)).toHaveAttribute('data-mode', 'page');
    await expect(page).toHaveTitle(wtString('en', 'pageTitle'));
    for (const lang of ['af', 'zu', 'xh'] as const) {
      await page.getByTestId(`walkthrough-lang-${lang}`).click();
      await expect(page).toHaveTitle(wtString(lang, 'pageTitle'));
    }
    await page.reload();
    await expect(walkthrough(page)).toHaveAttribute('lang', 'xh');
    await expect(page).toHaveTitle(wtString('xh', 'pageTitle'));
    expect(await flag(page)).not.toBeNull();
    await page.goto('/');
    await expect(walkthrough(page)).toHaveAttribute('data-mode', 'first-visit');
    await expect(walkthrough(page)).toHaveAttribute('lang', 'xh');
    await expect(page).toHaveTitle(wtString('xh', 'regionLabel'));
  });
});
