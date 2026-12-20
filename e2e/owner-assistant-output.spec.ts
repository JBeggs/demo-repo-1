import { test, expect, type Page } from '@playwright/test';
import { copyFileSync } from 'fs';
import path from 'path';
import { loginAsOwner, screenshotStep } from './helpers/auth';

/**
 * Owner AI editor, Brand tab. The AI provider is the e2e mock route (no real AI call): it answers with the
 * exact invalid output that was reported (no summary, "delete" actions, no prices), a valid change set,
 * and a capabilities reply that already ends with the options hint.
 */
const fixtureConfig = path.join(__dirname, 'fixtures', 'site-config.json');
const rootConfig = path.join(__dirname, '..', 'site-config.json');

const HINT = 'Use a quick action above or describe what you want to change in this section.';

const STYLING_PASTE = [
  '3. Styling & Visual Direction',
  'Colour: follow the 60-30-10 rule. 60% neutral background, 30% secondary colour, 10% accent for buttons.',
  'Typography: one heading font and one body font, with a clear size scale.',
  'Image consistency: same lighting and crop style across product photos.',
  'Whitespace: generous padding so the layout can breathe.',
  'Update products to sell golf balls',
].join('\n');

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
  const box = page.getByPlaceholder('Ask AI about brand…');
  await box.fill(text);
  await page.getByRole('button', { name: 'Send AI message' }).click();
}

async function expectNoHorizontalOverflow(page: Page) {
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
  test.describe(`owner assistant output (${vp.name})`, () => {
    test.use({ viewport: { width: vp.width, height: vp.height } });

    test('invalid model output shows a plain sentence plus real detail, never the bare 502 line', async ({
      page,
    }) => {
      await openBrandAssistant(page);
      await ask(page, 'I want to see what you can do?');
      const log = page.getByTestId('owner-assistant-log');
      await expect(log).toContainText('Here is what I can do');
      // Bug 2: the options sentence appears once in the capabilities reply.
      const logText = (await log.innerText()).split(HINT).length - 1;
      expect(logText).toBe(1);

      const response = page.waitForResponse((r) => r.url().includes('/api/owner/assistant'));
      await ask(page, STYLING_PASTE);
      const res = await response;
      expect(res.status()).toBe(502);
      const payload = (await res.json()) as { error?: string; code?: string; debugError?: { message?: string } };
      expect(payload.code).toBe('assistant_invalid_output');
      expect(payload.error).not.toContain('[');
      expect(payload.debugError?.message).toContain('products[0].action');

      const errorBox = page.getByTestId('owner-editor-error');
      await expect(errorBox).toBeVisible();
      const alert = errorBox.getByRole('alert');
      await expect(alert).toContainText("The assistant's proposed changes were incomplete, so nothing was changed.");
      await expect(alert).toContainText('left out the summary');
      await expect(alert).toContainText('does not support');
      await expect(alert).not.toContainText('Backend returned 502');
      // SHOW_DEBUG_ERRORS is on in e2e: the technical line names the real schema paths.
      const debug = errorBox.getByTestId('onboarding-debug-error-line');
      await expect(debug).toContainText('assistant_invalid_output');
      await expect(debug).toContainText('products[0].action');
      await expect(debug).toContainText('summary');

      await expectNoHorizontalOverflow(page);
      const box = await errorBox.boundingBox();
      expect(box).not.toBeNull();
      expect(box!.x).toBeGreaterThanOrEqual(0);
      expect(box!.x + box!.width).toBeLessThanOrEqual(vp.width + 1);
      await expect(page.getByText(/^Preview —/)).toHaveCount(0);
      await screenshotStep(page, `owner-assistant-invalid-output-${vp.name}`);
    });

    test('valid model output shows the change set preview with no error', async ({ page }) => {
      await openBrandAssistant(page);
      await ask(page, 'Update products to sell golf balls at R120 each');
      await expect(page.getByText('Preview — Sell golf balls')).toBeVisible({ timeout: 30_000 });
      await expect(page.getByTestId('owner-editor-error')).toHaveCount(0);
      const preview = page.locator('pre');
      await expect(preview).toContainText('"action": "remove"');
      await expect(preview).toContainText('"price": "120"');
      await expectNoHorizontalOverflow(page);
      await screenshotStep(page, `owner-assistant-valid-output-${vp.name}`);
    });
  });
}
