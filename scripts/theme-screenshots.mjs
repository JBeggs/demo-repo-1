import { chromium } from 'playwright';
import { writeFileSync } from 'fs';
import path from 'path';

const ARTIFACTS = '/opt/cursor/artifacts';
const BASE = process.env.SCREENSHOT_BASE || 'http://127.0.0.1:3000';

const storefrontConfig = {
  version: Date.now(),
  configured: true,
  companyId: '00000000-0000-4000-8000-000000000101',
  companySlug: 'demo-bakery',
  layout: 'modern',
  brandColor: '#6366f1',
  secondaryColor: '#111827',
  logoUrl: 'https://placehold.co/120x120/png?text=SB',
  name: 'Sunrise Bakery',
  tagline: 'Fresh every morning',
  description: 'Artisan bread and pastries baked daily in Cape Town.',
  about: 'Neighbourhood bakery with slow-fermented loaves.',
  contact: {
    email: 'hello@sunrisebakery.test',
    phone: '+27 21 555 0101',
    addressLine: '12 Main Road, Cape Town, ZA',
  },
  productRefs: [
    { id: '00000000-0000-4000-8000-000000000201', slug: 'sourdough-loaf' },
    { id: '00000000-0000-4000-8000-000000000202', slug: 'butter-croissant' },
  ],
  preferredLanguage: 'af',
  preferredLanguageLabel: 'Afrikaans',
  publishedAt: new Date().toISOString(),
};

async function snap(page, name) {
  const file = path.join(ARTIFACTS, name);
  await page.screenshot({ path: file, fullPage: true });
  console.log('saved', file);
}

async function setTheme(page, mode) {
  await page.evaluate((m) => {
    localStorage.setItem('sitebuilder-theme', m);
    document.documentElement.classList.toggle('dark', m === 'dark');
  }, mode);
}

async function runMode(browser, mode) {
  const context = await browser.newContext();
  const page = await context.newPage({ viewport: { width: 1280, height: 800 } });
  await page.goto(BASE, { waitUntil: 'domcontentloaded' });
  await setTheme(page, mode);

  writeFileSync(
    path.join(process.cwd(), 'site-config.json'),
    JSON.stringify({ version: 1, configured: false }, null, 2)
  );
  await page.goto(BASE, { waitUntil: 'networkidle' });
  await page.waitForTimeout(1500);
  await snap(page, `onboarding-${mode}.png`);

  writeFileSync(
    path.join(process.cwd(), 'site-config.json'),
    JSON.stringify(storefrontConfig, null, 2)
  );
  await page.goto(`${BASE}/?t=${Date.now()}`, { waitUntil: 'networkidle' });
  await page.waitForTimeout(1200);
  await snap(page, `storefront-${mode}.png`);

  await page.evaluate(() => {
    localStorage.setItem('auth_tokens', JSON.stringify({ access: 'mock-access', refresh: 'mock-refresh' }));
    localStorage.setItem('company_id', '00000000-0000-4000-8000-000000000101');
  });
  await page.goto(`${BASE}/owner`, { waitUntil: 'networkidle' });
  await page.waitForTimeout(2000);
  await snap(page, `owner-dashboard-${mode}.png`);

  await context.close();
}

async function run() {
  const browser = await chromium.launch();
  await runMode(browser, 'light');
  await runMode(browser, 'dark');
  await browser.close();
}

run().catch((e) => {
  console.error(e);
  process.exit(1);
});