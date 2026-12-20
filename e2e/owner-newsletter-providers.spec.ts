import { test, expect } from '@playwright/test';
import { copyFileSync, readFileSync, writeFileSync } from 'fs';
import path from 'path';
import { loginAsOwner } from './helpers/auth';

/** Newsletter provider: only "none" and "backend" are offered; an old saved Brevo or Mailchimp config still loads. */
const fixtureConfig = path.join(__dirname, 'fixtures', 'site-config.json');
const rootConfig = path.join(__dirname, '..', 'site-config.json');

function useConfig(newsletterProvider?: string) {
  copyFileSync(fixtureConfig, rootConfig);
  if (!newsletterProvider) return;
  const cfg = JSON.parse(readFileSync(rootConfig, 'utf8'));
  cfg.integrations = { ...(cfg.integrations ?? {}), newsletterProvider };
  writeFileSync(rootConfig, JSON.stringify(cfg, null, 2));
}

for (const vp of [
  { name: 'desktop', width: 1280, height: 900 },
  { name: 'phone-390', width: 390, height: 800 },
]) {
  test.describe('newsletter provider (' + vp.name + ')', () => {
    test.use({ viewport: { width: vp.width, height: vp.height } });

    test('Settings offers only Disabled and 3pillars backend, saves backend, and rejects a Brevo save with a plain message', async ({ page }) => {
      useConfig();
      await loginAsOwner(page, '/owner?tab=settings');
      const select = page.getByLabel('Newsletter provider');
      await expect(select).toBeVisible({ timeout: 30_000 });
      const options = await select.locator('option').allInnerTexts();
      expect(options.map((o) => o.trim())).toEqual(['Disabled', '3pillars backend (when available)']);
      await expect(page.getByText(/Brevo|Mailchimp/)).toHaveCount(0);

      await select.selectOption('backend');
      await page.getByRole('button', { name: 'Save settings' }).click();
      await expect(page.getByRole('button', { name: 'Saved' })).toBeVisible({ timeout: 30_000 });
      await page.reload();
      await expect(page.getByLabel('Newsletter provider')).toHaveValue('backend', { timeout: 30_000 });

      // A save that still names Brevo (an old client) is refused with a plain message.
      await page.route('**/api/owner/settings', async (route) => {
        if (route.request().method() !== 'PATCH') return route.continue();
        const body = JSON.parse(route.request().postData() ?? '{}');
        body.integrations = { ...body.integrations, newsletterProvider: 'brevo' };
        await route.continue({ postData: JSON.stringify(body) });
      });
      await page.getByRole('button', { name: 'Save settings' }).click();
      await expect(page.getByText('Brevo and Mailchimp are no longer supported. Choose "Disabled" or "3pillars backend" for the newsletter.')).toBeVisible({ timeout: 30_000 });
    });

    test('Editor Extras tab offers the same two choices', async ({ page }) => {
      useConfig();
      await loginAsOwner(page, '/owner?tab=editor');
      await page.getByRole('button', { name: 'Extras', exact: true }).click();
      const options = await page.locator('select').filter({ has: page.locator('option[value="backend"]') }).first().locator('option').allInnerTexts();
      expect(options.map((o) => o.trim())).toEqual(['Disabled', '3pillars backend']);
    });

    for (const legacy of ['brevo', 'mailchimp']) {
      test('a saved ' + legacy + ' config still loads and shows as Disabled', async ({ page }) => {
        useConfig(legacy);
        const home = await page.goto('/');
        expect(home?.status()).toBe(200);
        await loginAsOwner(page, '/owner?tab=settings');
        await expect(page.getByLabel('Newsletter provider')).toHaveValue('none', { timeout: 30_000 });
      });
    }
  });
}
