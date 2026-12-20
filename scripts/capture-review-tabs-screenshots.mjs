import { chromium } from 'playwright';
import { mkdirSync, readFileSync, writeFileSync } from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const cfgPath = path.join(path.dirname(fileURLToPath(import.meta.url)), '../site-config.json');
const OUT = '/opt/cursor/artifacts';
const BASE = process.env.PLAYWRIGHT_BASE_URL || 'http://localhost:3000';
mkdirSync(OUT, { recursive: true });

const backup = readFileSync(cfgPath, 'utf8');
const siteCfg = JSON.parse(backup);
siteCfg.configured = false;
writeFileSync(cfgPath, `${JSON.stringify(siteCfg, null, 2)}\n`);

const reviewState = {
  phase: 'review',
  chatLanguage: 'en',
  companyName: 'Sunrise Bakery',
  whatYouSell: 'Fresh bread and pastries',
  email: 'owner@example.com',
  password: 'passwordpassword',
  contactEmail: 'hello@sunrise.test',
  contactPhone: '0825551234',
  addressLine: '12 Main Rd, Cape Town',
  brandColor: '#2563EB',
  secondaryColor: '#F59E0B',
  layout: 'modern',
  brandColorsConfirmed: true,
  layoutConfirmed: true,
  products: [{ localId: 'p1', name: 'Sourdough', description: 'Loaf', price: '45', confirmed: true }],
  pageContent: {
    about: { title: 'About', heading: 'Our story', intro: 'Family bakery since 1990.' },
    contact: { title: 'Contact', heading: 'Visit us', intro: 'We love visitors.' },
    shop: { title: 'Shop', heading: 'Fresh today', intro: 'Order before noon.' },
  },
  featureConsent: { whatsapp_email_enquiries: true, storefront_contact_form: true },
  answerReview: {
    completed: true,
    proposals: [
      {
        id: 'fix-1',
        field: 'contactPhone',
        fieldLabel: 'Contact phone',
        currentValue: '0825551234',
        suggestedValue: '+27825551234',
        reason: 'Use international format for WhatsApp links.',
        source: 'rules',
      },
    ],
    decisions: {},
  },
  productsSkipped: false,
};

const browser = await chromium.launch();
const context = await browser.newContext({
  viewport: { width: 1280, height: 800 },
});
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
await page.goto(`${BASE}/?e2e=1`, { waitUntil: 'domcontentloaded' });
await page.evaluate((s) => {
  localStorage.setItem(
    'sitebuilder_onboarding_progress_v1',
    JSON.stringify({ version: 1, state: s, messages: [], screen: 'review' })
  );
}, reviewState);
await page.reload({ waitUntil: 'networkidle' });
await page.waitForSelector('text=Final review', { timeout: 25000 });
await page.screenshot({ path: `${OUT}/onboarding-review-tab-business-desktop.png`, fullPage: true });

await page.getByRole('tab', { name: 'Brand' }).click();
await page.waitForTimeout(400);
await page.screenshot({ path: `${OUT}/onboarding-review-tab-brand-desktop.png`, fullPage: true });

await page.getByRole('tab', { name: 'Contact' }).click();
await page.waitForTimeout(400);
await page.screenshot({ path: `${OUT}/onboarding-review-tab-contact-desktop.png`, fullPage: true });

await page.setViewportSize({ width: 390, height: 844 });
await page.getByRole('tab', { name: 'Plan' }).click();
await page.waitForTimeout(400);
await page.screenshot({ path: `${OUT}/onboarding-review-tab-plan-mobile.png`, fullPage: true });

writeFileSync(cfgPath, backup);
await browser.close();
console.log('Review tab screenshots saved to', OUT);