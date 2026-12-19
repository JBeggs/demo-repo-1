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
  brandColor: '#D97706',
  secondaryColor: '#111827',
  logoUrl: 'https://placehold.co/120x120/png?text=SB',
  name: 'Sunrise Bakery',
  tagline: 'Fresh every morning',
  description: 'Artisan bread and pastries baked daily in Cape Town.',
  about: 'We are a neighbourhood bakery focused on slow-fermented loaves and buttery pastries.',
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

async function run() {
  writeFileSync(
    path.join(process.cwd(), 'site-config.json'),
    JSON.stringify({ version: 1, configured: false }, null, 2)
  );

  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });

  await page.goto(BASE, { waitUntil: 'networkidle' });
  await page.waitForTimeout(2000);
  await snap(page, 'onboarding-language-step-mic.png');

  await page.getByRole('button', { name: 'Afrikaans' }).click();
  await page.waitForTimeout(1500);
  await snap(page, 'onboarding-afrikaans-language.png');

  await page.getByRole('button', { name: /gaan na hersiening|jump to review/i }).click();
  await page.waitForTimeout(500);
  await snap(page, 'onboarding-review-afrikaans.png');

  await page.goto(`${BASE}/?demo=progress`, { waitUntil: 'networkidle' });
  await page.waitForTimeout(600);
  await snap(page, 'onboarding-progress.png');

  writeFileSync(
    path.join(process.cwd(), 'site-config.json'),
    JSON.stringify(storefrontConfig, null, 2)
  );

  await page.goto(`${BASE}/shop?t=${Date.now()}`, { waitUntil: 'networkidle' });
  await page.waitForTimeout(1200);
  await snap(page, 'storefront-home.png');

  await page.goto(`${BASE}/owner?demo=owner-editor`, { waitUntil: 'networkidle' });
  await page.waitForTimeout(800);
  await snap(page, 'owner-ai-editor-preview.png');

  await browser.close();
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});