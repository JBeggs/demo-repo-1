import { test, expect, type Page } from '@playwright/test';
import { copyFileSync } from 'fs';
import path from 'path';
import { loginAsOwner, screenshotStep } from './helpers/auth';

/**
 * Owner AI editor, Brand tab, product request without using the Products tab ("curve ball").
 * The AI provider is the e2e mock route (canned answers, no real AI call). The model answers a bare
 * "add hockey sticks" with a create that has only a name; the APP must turn that into one question,
 * and after the owner's one-message answer produce a valid change set. Applying it shows the product-SEO
 * follow-up exactly once.
 */
const fixtureConfig = path.join(__dirname, 'fixtures', 'site-config.json');
const rootConfig = path.join(__dirname, '..', 'site-config.json');

async function openBrandAssistant(page: Page) {
  // Mock allowance is shared by the whole run; start each assistant test with a fresh one.
  expect((await page.request.post('/api/test/e2e/mock-ai-usage-reset')).ok()).toBeTruthy();
  copyFileSync(fixtureConfig, rootConfig);
  await loginAsOwner(page, '/owner?tab=editor');
  await expect(page.getByRole('heading', { name: 'AI site editor' }).first()).toBeVisible({
    timeout: 30_000,
  });
  await page.getByRole('button', { name: 'Brand', exact: true }).click();
}

async function ask(page: Page, text: string) {
  await page.getByPlaceholder('Ask AI about brand…').fill(text);
  await page.getByRole('button', { name: 'Send AI message' }).click();
}

async function expectInsideViewport(page: Page, testId: string, width: number) {
  const box = await page.getByTestId(testId).first().boundingBox();
  expect(box).not.toBeNull();
  expect(box!.x).toBeGreaterThanOrEqual(0);
  expect(box!.x + box!.width).toBeLessThanOrEqual(width + 1);
  const m = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    clientWidth: document.documentElement.clientWidth,
  }));
  expect(m.scrollWidth).toBeLessThanOrEqual(m.clientWidth + 1);
}

for (const vp of [
  { name: 'desktop', width: 1280, height: 900 },
  { name: 'phone-375', width: 375, height: 700 },
  { name: 'phone-320', width: 320, height: 700 },
]) {
  test.describe(`owner assistant asks for what it needs (${vp.name})`, () => {
    test.use({ viewport: { width: vp.width, height: vp.height } });

    test('incomplete product -> one question; answer -> preview; apply -> SEO follow-up once', async ({ page }) => {
      await openBrandAssistant(page);

      const response = page.waitForResponse((r) => r.url().includes('/api/owner/assistant'));
      await ask(page, 'Update products to sell hockey sticks');
      const res = await response;
      expect(res.status()).toBe(200);
      const body = (await res.json()) as { reply: string; changeSet: unknown; needsInfo: boolean };
      expect(body.needsInfo).toBe(true);
      expect(body.changeSet).toBeNull();
      // Built by the app, not the model: the model's own reply ("Done, I will add hockey sticks.") is gone.
      expect(body.reply).not.toContain('Done, I will add');
      for (const needed of ['the price (in rand)', 'a short description', 'a photo link (https://…)']) {
        expect(body.reply).toContain(needed);
      }
      expect(body.reply).toContain('To add “Hockey sticks” I need:');
      expect(body.reply).toContain('Should I keep them and add this alongside them');

      const log = page.getByTestId('owner-assistant-log');
      await expect(log).toContainText('To add “Hockey sticks” I need:');
      await expect(page.getByTestId('owner-editor-error')).toHaveCount(0);
      await expect(page.getByText(/^Preview —/)).toHaveCount(0);
      // The newest message is scrolled into view inside the log.
      const atBottom = await log.evaluate((el) => el.scrollHeight - el.scrollTop - el.clientHeight <= 2);
      expect(atBottom).toBe(true);
      await expectInsideViewport(page, 'owner-assistant-log', vp.width);
      await screenshotStep(page, `owner-assistant-question-${vp.name}`);

      await ask(page, 'Hockey sticks: R150, light and strong, use a placeholder image. Keep my other products.');
      await expect(page.getByText('Preview — Add hockey sticks')).toBeVisible({ timeout: 30_000 });
      await expect(page.locator('pre')).toContainText('"price": "150"');
      await expect(page.locator('pre')).toContainText('"useDefaultImage": true');
      await expect(page.getByTestId('owner-product-seo-followup')).toHaveCount(0);

      // Apply for real against the mock backend; the page reloads once the deploy is "live".
      const applied = page.waitForResponse((r) => r.url().includes('/api/owner/apply'));
      await page.getByRole('button', { name: 'Apply & deploy' }).click();
      const applyRes = await applied;
      expect(applyRes.status(), await applyRes.text()).toBe(200);

      const followUp = page.getByTestId('owner-product-seo-followup');
      await expect(followUp).toBeVisible({ timeout: 60_000 });
      await expect(followUp).toContainText('SEO title and description');
      await expect(followUp).toContainText('choose Edit on the product, then open the SEO section');
      await expect(page.getByTestId('owner-product-seo-followup')).toHaveCount(1);
      const link = followUp.getByRole('link', { name: 'Open Products' });
      await expect(link).toHaveAttribute('href', '/products');
      const linkBox = await link.boundingBox();
      expect(linkBox!.height).toBeGreaterThanOrEqual(44);
      await expectInsideViewport(page, 'owner-product-seo-followup', vp.width);
      await screenshotStep(page, `owner-assistant-seo-followup-${vp.name}`);

      // Once: a reload does not show it again.
      await page.reload();
      await expect(page.getByRole('heading', { name: 'AI site editor' }).first()).toBeVisible({ timeout: 30_000 });
      await expect(page.getByTestId('owner-product-seo-followup')).toHaveCount(0);
    });
  });
}

test.describe('the question is app-written in the owner language', () => {
  for (const [lang, header] of [
    ['af', 'Om “Hockey sticks” by te voeg het ek die volgende nodig:'],
    ['zu', 'Ukuze ngengeze “Hockey sticks” ngidinga lokhu:'],
    ['xh', 'Ukongeza “Hockey sticks” ndifuna oku:'],
  ] as const) {
    test(`${lang}`, async ({ page, request }) => {
      await openBrandAssistant(page);
      const creds = await page.evaluate(() => {
        const tokens = localStorage.getItem('auth_tokens');
        const parsed = tokens ? (JSON.parse(tokens) as { access?: string }) : null;
        return { access: parsed?.access ?? '', companyId: localStorage.getItem('company_id') ?? '' };
      });
      const res = await request.post('/api/owner/assistant', {
        headers: {
          Authorization: `Bearer ${creds.access}`,
          'X-Company-Id': creds.companyId,
          'Content-Type': 'application/json',
        },
        data: { message: 'Update products to sell hockey sticks', language: lang, history: [], editorTab: 'brand' },
      });
      expect(res.status()).toBe(200);
      const body = (await res.json()) as { reply: string; needsInfo: boolean; changeSet: unknown };
      expect(body.needsInfo).toBe(true);
      expect(body.changeSet).toBeNull();
      expect(body.reply.startsWith(header)).toBe(true);
      expect(body.reply).not.toContain('I need');
    });
  }
});
