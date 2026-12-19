import { test, expect, type Page } from '@playwright/test';
import { copyFileSync } from 'fs';
import path from 'path';
import { uiString } from '../src/lib/i18n/onboarding-ui';
import { localizeOnboardingOptions } from '../src/lib/i18n/onboarding-option-copy';
import { gotoOnboardingHome } from './helpers/onboarding-progress';

const launched = path.join(__dirname, 'fixtures', 'site-config.json');
const unlaunched = path.join(__dirname, 'fixtures', 'site-config-unlaunched.json');
const rootConfig = path.join(__dirname, '..', 'site-config.json');
const KEY = 'sitebuilder_onboarding_progress_v1';

const skip = {
  target_customers: true,
  tone: true,
  usp: true,
  service_area: true,
  hours: true,
  social: true,
  cta: true,
} as const;

type Lang = 'en' | 'af' | 'zu' | 'xh';
const LANGS: Lang[] = ['en', 'af', 'zu', 'xh'];

function fullState(overrides: Record<string, unknown> = {}) {
  return {
    phase: 'optional_extras',
    chatLanguage: 'en',
    billingPlanId: 'grow',
    email: 'owner@test.co.za',
    password: 'secret12',
    firstName: 'Jody',
    lastName: 'Beggs',
    companyName: 'Harbor Cafe',
    whatYouSell: 'Coffee',
    addressLine: '1 Main Rd',
    contactEmail: 'shop@test.co.za',
    contactPhoneSkipped: true,
    brandColor: '#0d9488',
    brandColorsConfirmed: true,
    layout: 'modern',
    layoutConfirmed: true,
    contextSkipped: { ...skip },
    siteMode: 'commerce',
    products: [{ localId: '1', name: 'Latte', price: '35', description: 'Hot', confirmed: true }],
    productsSkipped: false,
    optionalExtrasCompleted: false,
    featureConsent: {},
    ...overrides,
  };
}

async function seed(
  page: Page,
  state: Record<string, unknown>,
  messages: { id: string; role: string; content: string; createdAt: number }[],
  screen = 'chat'
) {
  await gotoOnboardingHome(page);
  const payload = { state, messages, screen };
  const put = await page.request.put('/api/onboarding/progress', { data: payload });
  expect(put.ok()).toBeTruthy();
  await page.evaluate(([k, p]) => localStorage.setItem(k, JSON.stringify(p)), [KEY, payload] as const);
  await page.reload();
  await page.getByTestId('onboarding-progress-hydrated').waitFor({ state: 'attached', timeout: 60_000 });
}

async function stored(page: Page) {
  return page.evaluate((k) => JSON.parse(localStorage.getItem(k) || '{}'), KEY) as Promise<{
    state?: Record<string, unknown>;
    messages?: { role: string; content: string }[];
    screen?: string;
  }>;
}

const bot = (i: number, content: string) => ({ id: 'a' + i, role: 'assistant', content, createdAt: 1000 + i });

test.beforeEach(() => copyFileSync(unlaunched, rootConfig));
test.afterEach(() => copyFileSync(launched, rootConfig));

for (const vp of [
  { name: 'phone 390', width: 390, height: 844 },
  { name: 'desktop 1280', width: 1280, height: 800 },
]) {
  test.describe(vp.name, () => {
    test.use({ viewport: { width: vp.width, height: vp.height } });

    test('(F1) Save my choices sends no meta message and makes no AI answer-review call; the user can still get to Check my answers', async ({
      page,
    }) => {
      let answerReviewCalls = 0;
      page.on('request', (req) => {
        if (req.url().includes('/api/onboarding/answer-review')) answerReviewCalls++;
      });
      await seed(page, fullState(), [bot(1, 'Pick your extras below.')]);
      await page.getByTestId('onboarding-optional-extras-continue').click();
      await expect
        .poll(async () => (await stored(page)).state?.optionalExtrasCompleted, { timeout: 30_000 })
        .toBe(true);
      await expect(page.getByTestId('onboarding-optional-extras')).toHaveCount(0);
      const after = await stored(page);
      // Only the original assistant message and the user's own "Save my choices": nothing added by the bot.
      expect(after.messages!.map((m) => m.role)).toEqual(['assistant', 'user']);
      const all = (after.messages ?? []).map((m) => m.content).join(' ');
      expect(all).not.toMatch(/back in chat|review panel|launch when ready|ready to launch/i);
      await expect(page.getByTestId('onboarding-answer-review-panel')).toHaveCount(0);
      await expect(page.getByRole('button', { name: uiString('en', 'checkMyAnswers') }).first()).toBeVisible();
      await page.waitForTimeout(1500);
      expect(answerReviewCalls, 'Save must not start the AI answer review').toBe(0);
    });

    test('(F1b) after the answers are checked, Save goes straight to the review panel with a Launch button', async ({
      page,
    }) => {
      await seed(
        page,
        fullState({ answerReview: { proposals: [], decisions: {}, completed: true } }),
        [bot(1, 'Pick your extras below.')]
      );
      await page.getByTestId('onboarding-optional-extras-continue').click();
      await expect(page.getByTestId('onboarding-review-panel')).toBeVisible({ timeout: 30_000 });
      await expect(
        page.getByRole('button', { name: uiString('en', 'launch') })
      ).toBeEnabled();
      const after = await stored(page);
      expect(after.messages!.map((m) => m.role)).toEqual(['assistant', 'user']);
    });

    for (const lang of LANGS) {
      test('(F1c) ' + lang + ': the Back to review panel chip navigates silently and the review panel opens', async ({
        page,
      }) => {
        const chip = localizeOnboardingOptions(['Back to review panel'], lang)[0];
        await seed(
          page,
          fullState({
            phase: 'open_chat',
            chatLanguage: lang,
            optionalExtrasCompleted: true,
            answerReview: { proposals: [], decisions: {}, completed: true },
          }),
          [bot(1, 'Hello')]
        );
        await page.getByRole('button', { name: chip, exact: true }).click();
        await expect(page.getByTestId('onboarding-review-panel')).toBeVisible({ timeout: 30_000 });
        const after = await stored(page);
        expect(after.messages!.map((m) => m.role)).toEqual(['assistant']);
        await expect(
          page.getByRole('button', { name: uiString(lang, 'launch') })
        ).toBeEnabled();
      });
    }

    test('(F3) no excess white space under the chat card or composer', async ({ page }) => {
      for (const phase of ['company_name', 'open_chat']) {
        await seed(
          page,
          fullState({
            phase,
            optionalExtrasCompleted: phase === 'open_chat',
            companyName: phase === 'company_name' ? undefined : 'Harbor Cafe',
          }),
          [bot(1, 'Hello')]
        );
        const card = page.getByTestId('onboarding-chat-card');
        await expect(card).toBeVisible();
        const m = await page.evaluate(() => {
          const c = document.querySelector('[data-testid="onboarding-chat-card"]')!.getBoundingClientRect();
          const ta = document.querySelector('textarea')!.getBoundingClientRect();
          return {
            vh: window.innerHeight,
            cardBottom: c.bottom,
            textareaBottom: ta.bottom,
            docH: document.documentElement.scrollHeight,
          };
        });
        const maxBelowCard = vp.width >= 640 ? 24 : 4;
        expect(m.vh - m.cardBottom, phase + ': card bottom to viewport bottom').toBeLessThanOrEqual(maxBelowCard);
        expect(m.cardBottom - m.textareaBottom, phase + ': composer to card bottom').toBeLessThanOrEqual(48);
        expect(m.docH, phase + ': page does not scroll past the viewport').toBeLessThanOrEqual(m.vh + 1);
      }
    });
  });
}

test('(F3b) tall and phone screens: chat card reaches the bottom padding in plain chat and after-save chat', async ({
  page,
}) => {
  const sizes = [
    { width: 1440, height: 900 },
    { width: 1512, height: 982 },
    { width: 1728, height: 1117 },
    { width: 1920, height: 1080 },
    { width: 2560, height: 1440 },
    { width: 390, height: 844 },
  ];
  for (const phase of ['company_name', 'open_chat']) {
    await seed(
      page,
      fullState({
        phase,
        optionalExtrasCompleted: phase === 'open_chat',
        companyName: phase === 'company_name' ? undefined : 'Harbor Cafe',
      }),
      [bot(1, 'Hello')]
    );
    for (const size of sizes) {
      await page.setViewportSize(size);
      await expect(page.getByTestId('onboarding-chat-card')).toBeVisible();
      // Resizing updates --onboarding-vh on the browser's resize event; wait for that layout
      // to land (a condition wait, not a retry of the assertion).
      await expect
        .poll(
          () =>
            page.evaluate(
              () => document.documentElement.scrollHeight - window.innerHeight
            ),
          { timeout: 10_000 }
        )
        .toBeLessThanOrEqual(1);
      const m = await page.evaluate(() => {
        const c = document.querySelector('[data-testid="onboarding-chat-card"]')!.getBoundingClientRect();
        const ta = document.querySelector('textarea')!.getBoundingClientRect();
        return {
          vh: window.innerHeight,
          cardBottom: c.bottom,
          textareaBottom: ta.bottom,
          docH: document.documentElement.scrollHeight,
        };
      });
      const label = phase + ' @ ' + size.width + 'x' + size.height;
      const maxBelowCard = size.width >= 640 ? 24 : 4;
      expect(m.vh - m.cardBottom, label + ': card bottom to viewport bottom').toBeLessThanOrEqual(maxBelowCard);
      expect(m.cardBottom - m.textareaBottom, label + ': composer to card bottom').toBeLessThanOrEqual(48);
      expect(m.docH, label + ': page does not scroll past the viewport').toBeLessThanOrEqual(m.vh + 1);
    }
  }
});

test.describe('(F2) first name and surname are two separate questions', () => {
  test.use({ viewport: { width: 390, height: 844 } });
  for (const lang of LANGS) {
    test(lang + ': first name, then surname, never together', async ({ page }) => {
      await seed(
        page,
        fullState({
          phase: 'account_names',
          chatLanguage: lang,
          firstName: undefined,
          lastName: undefined,
          password: undefined,
          companyName: undefined,
          whatYouSell: undefined,
        }),
        [bot(1, uiString(lang, 'accountFirstNamePrompt'))]
      );
      const area = page.locator('textarea').first();
      const send = async (text: string) => {
        await area.fill(text);
        await page.keyboard.press('Enter');
        await expect(area).toHaveValue('');
      };
      const lastBot = async () => {
        const s = await stored(page);
        return [...(s.messages ?? [])].reverse().find((m) => m.role === 'assistant')?.content;
      };

      await send('jody');
      await expect.poll(lastBot, { timeout: 30_000 }).toBe(uiString(lang, 'accountLastNamePrompt'));
      let s = await stored(page);
      expect(s.state?.firstName).toBe('jody');
      expect(s.state?.lastName).toBeUndefined();
      expect(s.state?.phase).toBe('account_names');
      await expect(area).toHaveAttribute('placeholder', uiString(lang, 'accountLastNamePrompt'));

      await send('beggs');
      await expect.poll(async () => (await stored(page)).state?.phase, { timeout: 30_000 }).toBe('account_password');
      s = await stored(page);
      expect(s.state?.firstName).toBe('jody');
      expect(s.state?.lastName).toBe('beggs');
      // The owner password step follows with the localized prompt (no English leak).
      await expect.poll(lastBot, { timeout: 30_000 }).toBe(uiString(lang, 'accountPasswordPrompt'));
    });
  }

  test('en: invalid first name and surname are re-asked one at a time', async ({ page }) => {
    await seed(
      page,
      fullState({
        phase: 'account_names',
        firstName: undefined,
        lastName: undefined,
        password: undefined,
        companyName: undefined,
        whatYouSell: undefined,
      }),
      [bot(1, uiString('en', 'accountFirstNamePrompt'))]
    );
    const area = page.locator('textarea').first();
    await area.fill('1234');
    await page.keyboard.press('Enter');
    await expect
      .poll(async () => (await stored(page)).messages?.at(-1)?.content, { timeout: 30_000 })
      .toBe(uiString('en', 'accountFirstNameInvalid'));
    await area.fill('Jody');
    await page.keyboard.press('Enter');
    await expect
      .poll(async () => (await stored(page)).messages?.at(-1)?.content, { timeout: 30_000 })
      .toBe(uiString('en', 'accountLastNamePrompt'));
    await area.fill('x@y.co');
    await page.keyboard.press('Enter');
    await expect
      .poll(async () => (await stored(page)).messages?.at(-1)?.content, { timeout: 30_000 })
      .toBe(uiString('en', 'accountLastNameInvalid'));
  });
});
