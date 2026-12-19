/**
 * TLC + mobile pass screenshots (320, 375, 1280 where noted).
 * PLAYWRIGHT_REUSE_SERVER=1 PLAYWRIGHT_BASE_URL=http://127.0.0.1:3010 node scripts/capture-tlc-mobile-screens.mjs
 */
import { chromium } from 'playwright';
import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from 'fs';
import path from 'path';

const BASE = process.env.PLAYWRIGHT_BASE_URL || 'http://127.0.0.1:3010';
const ART = '/opt/cursor/artifacts/tlc-pass';
const rootConfig = path.join(process.cwd(), 'site-config.json');
const launched = path.join(process.cwd(), 'e2e/fixtures/site-config.json');
const unlaunched = path.join(process.cwd(), 'e2e/fixtures/site-config-unlaunched.json');

mkdirSync(ART, { recursive: true });

async function shot(page, name) {
  const file = path.join(ART, `${name}.png`);
  await page.screenshot({ path: file, fullPage: true });
  console.log(file);
}

async function captureRoute(browser, route, widths, label, configBackup) {
  const context = await browser.newContext({ colorScheme: 'dark' });
  const page = await context.newPage();
  for (const w of widths) {
    await page.setViewportSize({ width: w, height: Math.max(800, w * 1.5) });
    await page.goto(`${BASE}${route}`, { waitUntil: 'networkidle', timeout: 120_000 });
    await page.waitForTimeout(w === 320 ? 800 : 400);
    await shot(page, `${label}-${w}`);
  }
  await context.close();
  writeFileSync(rootConfig, configBackup);
}

async function main() {
  const backup = readFileSync(rootConfig, 'utf8');
  const browser = await chromium.launch();

  copyFileSync(launched, rootConfig);
  const storefrontRoutes = [
    ['/', 'home'],
    ['/shop', 'shop'],
    ['/about', 'about'],
    ['/shop/sourdough-loaf', 'product-detail'],
    ['/checkout', 'checkout-after-add'],
    ['/login', 'account-login'],
    ['/signup', 'account-signup'],
  ];

  for (const [route, label] of storefrontRoutes) {
    const ctx = await browser.newContext({ colorScheme: 'light' });
    const page = await ctx.newPage();
    if (route === '/checkout') {
      await page.goto(`${BASE}/shop/sourdough-loaf`, { waitUntil: 'networkidle' });
      await page.getByRole('button', { name: /Add to cart/i }).click();
    }
    for (const w of [320, 375, 1280]) {
      await page.setViewportSize({ width: w, height: w < 400 ? 844 : 900 });
      await page.goto(`${BASE}${route}`, { waitUntil: 'networkidle', timeout: 120_000 });
      await shot(page, `${label}-${w}`);
    }
    await ctx.close();
  }

  copyFileSync(launched, rootConfig);
  const ownerRoutes = [
    ['/owner', 'owner-dashboard'],
    ['/products?tab=list', 'owner-products'],
    ['/owner?tab=settings', 'owner-settings'],
  ];
  for (const [route, label] of ownerRoutes) {
    const ctx = await browser.newContext();
    const page = await ctx.newPage();
    const loginNext = route.startsWith('/products') ? '/products' : '/owner';
    await page.goto(`${BASE}/login?next=${encodeURIComponent(loginNext)}`);
    await page.locator('input[type="email"]').fill('owner@sunrise.test');
    await page.locator('input[type="password"]').fill('OwnerPass1!');
    await page.getByRole('button', { name: /^Sign in$/i }).click();
    await page.waitForURL(`**${loginNext}**`, { timeout: 60_000 });
    for (const w of [320, 375]) {
      await page.setViewportSize({ width: w, height: 844 });
      await page.goto(`${BASE}${route}`, { waitUntil: 'networkidle', timeout: 120_000 });
      await shot(page, `${label}-${w}`);
    }
    await ctx.close();
  }

  copyFileSync(unlaunched, rootConfig);
  const ctx = await browser.newContext();
  const page = await ctx.newPage();
  for (const w of [320, 375]) {
    await page.setViewportSize({ width: w, height: 844 });
    await page.goto(`${BASE}/?e2e=1`, { waitUntil: 'networkidle', timeout: 120_000 });
    await page.getByTestId('onboarding-chat-card').waitFor({ timeout: 60_000 });
    await shot(page, `wizard-onboarding-${w}`);
  }
  await ctx.close();

  writeFileSync(rootConfig, backup);
  await browser.close();
  console.log('done');
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});