import { test, expect, type Page } from '@playwright/test';
import { copyFileSync } from 'fs';
import path from 'path';

const launched = path.join(__dirname, 'fixtures', 'site-config.json');
const unlaunched = path.join(__dirname, 'fixtures', 'site-config-unlaunched.json');
const walkthroughSeen = path.join(__dirname, 'fixtures', 'walkthrough-seen.storage.json');
const rootConfig = path.join(__dirname, '..', 'site-config.json');

async function openPlanPicker(page: Page, language: RegExp) {
  copyFileSync(unlaunched, rootConfig);
  await page.goto('/', { waitUntil: 'networkidle' });
  await page.getByRole('button', { name: language }).click();
  await expect(page.getByTestId('onboarding-selectable-plans')).toBeVisible({ timeout: 60_000 });
}

const look = (page: Page, id: string) =>
  page.getByTestId(`onboarding-plan-card-${id}`).evaluate((el) => {
    const s = getComputedStyle(el);
    return { border: s.borderTopColor, bg: s.backgroundColor, scale: s.scale, translate: s.translate, shadow: s.boxShadow };
  });

test.describe('plan cards: pressed state and selection', () => {
  test.afterEach(() => copyFileSync(launched, rootConfig));

  for (const [name, language, vp, touch] of [
    ['en @390 touch', /^English$/i, { width: 390, height: 844 }, true],
    ['xh @390 touch', /^isiXhosa$/i, { width: 390, height: 844 }, true],
    ['en @1280', /^English$/i, { width: 1280, height: 800 }, false],
    ['xh @1280', /^isiXhosa$/i, { width: 1280, height: 800 }, false],
  ] as const) {
    test(`${name}: pressing a card shows feedback; clicking it sets aria-checked`, async ({ browser }) => {
      const ctx = await browser.newContext({
        viewport: vp,
        // new contexts do not inherit the config's storageState: start as a returning visitor
        storageState: walkthroughSeen,
        ...(touch ? { isMobile: true, hasTouch: true, deviceScaleFactor: 2 } : {}),
      });
      const page = await ctx.newPage();
      await openPlanPicker(page, language);
      const card = page.getByTestId('onboarding-plan-card-start');
      await card.scrollIntoViewIfNeeded();
      const before = await look(page, 'start');
      const box = (await card.boundingBox())!;
      await page.mouse.move(box.x + box.width / 2, box.y + 20);
      await page.mouse.down();
      await page.waitForTimeout(300);
      const pressed = await look(page, 'start');
      expect(pressed, 'pressed look differs from resting look').not.toEqual(before);
      expect(pressed.scale, 'pressed card is scaled down').not.toBe('none');
      await page.mouse.move(2, 2);
      await page.mouse.up();

      const free = page.getByTestId('onboarding-plan-card-free');
      await free.click();
      await expect(free).toHaveAttribute('aria-checked', 'true');
      for (const other of ['start', 'grow']) {
        const o = page.getByTestId(`onboarding-plan-card-${other}`);
        if (await o.count()) await expect(o.first()).toHaveAttribute('aria-checked', 'false');
      }
      await ctx.close();
    });
  }
});
