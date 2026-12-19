/**
 * Shop + about TLC screenshots with cookie banner shown and dismissed.
 * PLAYWRIGHT_BASE_URL=http://127.0.0.1:3010 node scripts/capture-shop-about-cookie-screens.mjs
 */
import { chromium } from 'playwright';
import { copyFileSync, mkdirSync } from 'fs';
import path from 'path';

const BASE = process.env.PLAYWRIGHT_BASE_URL || 'http://127.0.0.1:3010';
const ART = '/opt/cursor/artifacts/tlc-pass';
const launched = path.join(process.cwd(), 'e2e/fixtures/site-config.json');
const rootConfig = path.join(process.cwd(), 'site-config.json');

async function shot(page, name) {
  mkdirSync(ART, { recursive: true });
  const file = path.join(ART, `${name}.png`);
  await page.screenshot({ path: file, fullPage: true });
  console.log(file);
}

async function main() {
  copyFileSync(launched, rootConfig);
  const browser = await chromium.launch();
  for (const route of [
    { path: '/shop', label: 'shop' },
    { path: '/about', label: 'about' },
  ]) {
    const widths = route.label === 'about' ? [320, 375, 1024, 1280] : [320, 375, 1280];
    for (const w of widths) {
      const context = await browser.newContext();
      const page = await context.newPage();
      await page.setViewportSize({ width: w, height: w < 400 ? 844 : 900 });
      await page.goto(`${BASE}${route.path}`, { waitUntil: 'networkidle', timeout: 120_000 });
      const banner = page.getByTestId('storefront-cookie-banner');
      if (await banner.isVisible().catch(() => false)) {
        await shot(page, `${route.label}-${w}-cookie-shown`);
        await page.getByTestId('storefront-cookie-dismiss').click();
        await banner.waitFor({ state: 'hidden', timeout: 10_000 });
      }
      await shot(page, `${route.label}-${w}-cookie-dismissed`);
      await context.close();
    }
  }
  await browser.close();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});