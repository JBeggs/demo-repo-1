import { chromium } from 'playwright';
import { mkdirSync, readFileSync, writeFileSync } from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const OUT = '/opt/cursor/artifacts';
const BASE = process.env.PLAYWRIGHT_BASE_URL || 'http://localhost:3000';
mkdirSync(OUT, { recursive: true });

const browser = await chromium.launch();
const context = await browser.newContext({ viewport: { width: 1280, height: 900 } });
const page = await context.newPage();

async function shot(name, opts = {}) {
  await page.goto(opts.url || `${BASE}${opts.path}`, { waitUntil: 'networkidle' });
  if (opts.waitFor) await page.waitForSelector(opts.waitFor, { timeout: 20000 });
  await page.screenshot({ path: `${OUT}/${name}`, fullPage: opts.fullPage !== false });
  console.log('saved', name);
}

try {
  await shot('fix-checkout-footer-after.png', { path: '/checkout', waitFor: 'text=Checkout' });
  await shot('fix-news-home-no-newsletter-after.png', { path: '/demo-news' });
  await shot('fix-grow-plan-optional-copy-after.png', {
    path: '/onboarding',
    waitFor: 'text=Grow',
  });
} finally {
  await browser.close();
}