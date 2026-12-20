/**
 * Layout picker thumbnails — desktop + 390px, light + dark.
 * PLAYWRIGHT_BASE_URL=http://localhost:3000 node scripts/capture-layout-picker-thumbnails.mjs
 */
import { chromium } from 'playwright';
import { mkdirSync, readFileSync, writeFileSync } from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const OUT = '/opt/cursor/artifacts';
const BASE = process.env.PLAYWRIGHT_BASE_URL || 'http://localhost:3000';
const label = process.env.LAYOUT_CAPTURE_LABEL || 'after';
const cfgPath = path.join(path.dirname(fileURLToPath(import.meta.url)), '../site-config.json');
mkdirSync(OUT, { recursive: true });

const sharedState = {
  chatLanguage: 'en',
  phase: 'layout',
  companyName: 'Lantern Studio',
  brandColor: '#0F766E',
  secondaryColor: '#FBBF24',
  layout: 'modern',
  pricingIntroShown: true,
};

async function seed(page, viewport) {
  await page.setViewportSize(viewport);
  await page.goto(`${BASE}/?e2e=1`, { waitUntil: 'domcontentloaded' });
  await page.evaluate(({ state }) => {
    localStorage.removeItem('company_id');
    localStorage.setItem(
      'sitebuilder_onboarding_progress_v1',
      JSON.stringify({
        version: 1,
        state,
        messages: [
          {
            id: 'm1',
            role: 'assistant',
            content: 'Choose a homepage layout using the picker below.',
            createdAt: 1,
          },
        ],
        screen: 'chat',
      })
    );
  }, { state: sharedState });
  await page.reload({ waitUntil: 'networkidle' });
  await page.waitForSelector('text=Homepage layout', { timeout: 20000 });
  await page.waitForSelector('text=Bold hero', { timeout: 10000 });
}

const backup = readFileSync(cfgPath, 'utf8');
const siteCfg = JSON.parse(backup);
siteCfg.configured = false;
writeFileSync(cfgPath, `${JSON.stringify(siteCfg, null, 2)}\n`);

const browser = await chromium.launch();
try {
  const context = await browser.newContext();
  await context.route('**/api/onboarding/progress**', async (route) => {
    if (route.request().method() === 'GET') {
      await route.fulfill({
        contentType: 'application/json',
        body: JSON.stringify({ configured: false }),
      });
      return;
    }
    await route.fulfill({ contentType: 'application/json', body: JSON.stringify({ ok: true }) });
  });

  for (const [theme, vp, name] of [
    ['light', { width: 1280, height: 800 }, 'desktop-light'],
    ['dark', { width: 1280, height: 800 }, 'desktop-dark'],
    ['light', { width: 390, height: 844 }, 'mobile-390-light'],
    ['dark', { width: 390, height: 844 }, 'mobile-390-dark'],
  ]) {
    const page = await context.newPage();
    if (theme === 'dark') {
      await page.emulateMedia({ colorScheme: 'dark' });
    }
    await seed(page, vp);
    const file = `${OUT}/layout-picker-thumbnails-${label}-${name}.png`;
    await page.screenshot({ path: file, fullPage: true });
    console.log('saved', path.basename(file));
    await page.close();
  }
} finally {
  writeFileSync(cfgPath, backup);
  await browser.close();
}