import { chromium } from 'playwright';
import { mkdirSync } from 'fs';

const OUT = '/opt/cursor/artifacts';
const BASE = process.env.PLAYWRIGHT_BASE_URL || 'http://localhost:3000';
mkdirSync(OUT, { recursive: true });

const browser = await chromium.launch();

async function shot(name, branding, viewport) {
  const context = await browser.newContext({ viewport });
  await context.route('**/api/public/branding**', async (route) => {
    await route.fulfill({ contentType: 'application/json', body: JSON.stringify(branding) });
  });
  const page = await context.newPage();
  await page.goto(`${BASE}/login`, { waitUntil: 'networkidle' });
  await page.waitForSelector('text=Sign in', { timeout: 20000 });
  await page.screenshot({ path: `${OUT}/${name}`, fullPage: true });
  await context.close();
}

await shot('auth-login-with-logo-desktop.png', {
  hasSite: true,
  name: 'Sunrise Bakery',
  logoUrl: 'https://placehold.co/128x128/png?text=Logo',
  brandColor: '#D97706',
}, { width: 1280, height: 800 });

await shot('auth-login-no-logo-desktop.png', {
  hasSite: true,
  name: 'Coastal Surf Co',
  logoUrl: null,
  brandColor: '#0EA5E9',
}, { width: 1280, height: 800 });

await shot('auth-login-with-logo-mobile.png', {
  hasSite: true,
  name: 'Sunrise Bakery',
  logoUrl: 'https://placehold.co/128x128/png?text=Logo',
  brandColor: '#D97706',
}, { width: 390, height: 844 });

await browser.close();