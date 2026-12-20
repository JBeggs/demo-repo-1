/**
 * Before/after screenshots for brand-colours panel scroll fix (desktop + mobile).
 * Run with dev server up: PLAYWRIGHT_BASE_URL=http://localhost:3000 node scripts/capture-brand-colors-scroll.mjs
 */
import { chromium } from 'playwright';
import { mkdirSync, readFileSync, writeFileSync } from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const cfgPath = path.join(path.dirname(fileURLToPath(import.meta.url)), '../site-config.json');
const OUT = '/opt/cursor/artifacts';
const BASE = process.env.PLAYWRIGHT_BASE_URL || 'http://localhost:3000';
const label = process.env.SCROLL_CAPTURE_LABEL || 'after';
mkdirSync(OUT, { recursive: true });

const sharedState = {
  chatLanguage: 'en',
  products: [],
  pricingIntroShown: true,
  companyName: 'Billy boardshorts',
  whatYouSell: 'Surf and beach shorts',
  brandColor: '#0EA5E9',
  secondaryColor: '#F97316',
  layout: 'bold',
  productsSkipped: true,
};

async function seed(page, viewport) {
  await page.setViewportSize(viewport);
  await page.goto(`${BASE}/?e2e=1`, { waitUntil: 'domcontentloaded' });
  await page.evaluate(
    ({ state }) => {
      localStorage.removeItem('company_id');
      localStorage.setItem(
        'sitebuilder_onboarding_progress_v1',
        JSON.stringify({
          version: 1,
          state: { ...state, phase: 'brand_colors' },
          messages: [
            {
              id: 'm1',
              role: 'assistant',
              content: 'Pick brand colours using the palette picker below.',
              createdAt: 1,
            },
          ],
          screen: 'chat',
        })
      );
    },
    { state: sharedState }
  );
  await page.reload({ waitUntil: 'networkidle' });
  await page.waitForSelector('text=Brand colours', { timeout: 20000 });
  await page.waitForSelector('text=Use colours', { timeout: 10000 });
}

async function shot(page, name) {
  const out = `${OUT}/brand-colors-scroll-${label}-${name}.png`;
  await page.screenshot({ path: out });
  return out;
}

const siteCfg = JSON.parse(readFileSync(cfgPath, 'utf8'));
const savedConfigured = siteCfg.configured;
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

  const page = await context.newPage();
  await seed(page, { width: 390, height: 700 });
  const mobileTop = await shot(page, 'mobile-top');
  async function scrollChatToBottom() {
    const outer = page.locator('.min-h-0.flex-1.overflow-y-auto');
    if ((await outer.count()) > 0) {
      await outer.first().evaluate((el) => {
        el.scrollTop = el.scrollHeight;
      });
      return;
    }
    const inner = page.locator('.flex-1.space-y-4.overflow-y-auto');
    if ((await inner.count()) > 0) {
      await inner.first().evaluate((el) => {
        el.scrollTop = el.scrollHeight;
      });
    }
  }

  await scrollChatToBottom();
  await page.waitForTimeout(300);
  const mobileBottom = await shot(page, 'mobile-scrolled');

  await seed(page, { width: 1280, height: 720 });
  const desktopTop = await shot(page, 'desktop-top');
  await scrollChatToBottom();
  await page.waitForTimeout(300);
  const desktopBottom = await shot(page, 'desktop-scrolled');

  console.log(JSON.stringify({ label, mobileTop, mobileBottom, desktopTop, desktopBottom }));
} finally {
  siteCfg.configured = savedConfigured;
  writeFileSync(cfgPath, `${JSON.stringify(siteCfg, null, 2)}\n`);
  await browser.close();
}