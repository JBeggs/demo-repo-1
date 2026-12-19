import { chromium } from 'playwright';
import { mkdirSync, readFileSync, writeFileSync } from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const cfgPath = path.join(path.dirname(fileURLToPath(import.meta.url)), '../site-config.json');
const OUT = '/opt/cursor/artifacts';
const BASE = process.env.PLAYWRIGHT_BASE_URL || 'http://localhost:3000';
mkdirSync(OUT, { recursive: true });

const siteCfg = JSON.parse(readFileSync(cfgPath, 'utf8'));
const savedConfigured = siteCfg.configured;
siteCfg.configured = false;
writeFileSync(cfgPath, `${JSON.stringify(siteCfg, null, 2)}\n`);

const browser = await chromium.launch();
const context = await browser.newContext({ viewport: { width: 1280, height: 800 } });
await context.route('**/api/onboarding/answer-review**', async (route) => {
  await route.fulfill({
    contentType: 'application/json',
    body: JSON.stringify({
      proposals: [
        {
          id: 'fix-1',
          source: 'rules',
          field: 'companyName',
          fieldLabel: 'Company / site name',
          currentValue: 'Password saved securely',
          suggestedValue: 'Billy boardshorts',
          reason: 'This looks like a system message — not your business name.',
        },
        {
          id: 'fix-2',
          source: 'rules',
          field: 'contactEmail',
          fieldLabel: 'Contact email',
          currentValue: 'not-an-email',
          suggestedValue: 'billy@example.com',
          reason: 'Contact email should be a valid address customers can use.',
        },
      ],
      usesOwnerAiAllowance: false,
    }),
  });
});
await context.route('**/api/onboarding/progress**', async (route) => {
  if (route.request().method() === 'GET') {
    await route.fulfill({ contentType: 'application/json', body: JSON.stringify({ configured: false }) });
    return;
  }
  await route.fulfill({ contentType: 'application/json', body: JSON.stringify({ ok: true }) });
});

const state = {
  chatLanguage: 'en',
  phase: 'answer_review',
  pricingIntroShown: true,
  email: 'billy@example.com',
  password: 'passwordpassword',
  companyName: 'Password saved securely',
  whatYouSell: 'Surf and beach shorts',
  targetCustomers: 'Surfers',
  addressLine: 'Beach Rd, Durban',
  contactEmail: 'not-an-email',
  brandColor: '#0EA5E9',
  layout: 'bold',
  productsSkipped: true,
  pageContent: {
    about: { title: 'About', heading: 'About Billy', intro: 'We make shorts.' },
    contact: { title: 'Contact', heading: 'Contact', intro: 'Say hi.' },
    shop: { title: 'Shop', heading: 'Shop', intro: 'Browse.' },
  },
  featureConsent: {
    whatsapp_email_enquiries: true,
    custom_domain: false,
    online_card_checkout: false,
    newsletter_signup: false,
  },
};

const page = await context.newPage();
await page.goto(`${BASE}/?e2e=1`, { waitUntil: 'domcontentloaded' });
await page.evaluate((s) => {
  localStorage.setItem(
    'sitebuilder_onboarding_progress_v1',
    JSON.stringify({
      version: 1,
      state: s,
      messages: [{ id: 'm1', role: 'assistant', content: 'Check your answers next.', createdAt: 1 }],
      screen: 'answer_review',
    })
  );
}, state);
await page.reload({ waitUntil: 'networkidle' });
await page.waitForSelector('text=Check my answers', { timeout: 25000 });
await page.waitForSelector('text=Password saved securely', { timeout: 15000 });
await page.screenshot({ path: `${OUT}/onboarding-answer-review-fixes.png`, fullPage: true });

siteCfg.configured = savedConfigured;
writeFileSync(cfgPath, `${JSON.stringify(siteCfg, null, 2)}\n`);
await browser.close();