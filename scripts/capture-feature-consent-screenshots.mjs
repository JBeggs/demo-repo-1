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
await context.route('**/api/onboarding/progress**', async (route) => {
  if (route.request().method() === 'GET') {
    await route.fulfill({ contentType: 'application/json', body: JSON.stringify({ configured: false }) });
    return;
  }
  await route.fulfill({ contentType: 'application/json', body: JSON.stringify({ ok: true }) });
});

const state = {
  chatLanguage: 'en',
  phase: 'feature_consent',
  pricingIntroShown: true,
  email: 'billy@example.com',
  password: 'passwordpassword',
  companyName: 'Billy boardshorts',
  whatYouSell: 'Surf and beach shorts',
  targetCustomers: 'Surfers',
  addressLine: 'Beach Rd, Durban',
  contactEmail: 'billy@example.com',
  brandColor: '#0EA5E9',
  secondaryColor: '#F97316',
  layout: 'bold',
  productsSkipped: true,
  pageContent: {
    about: { title: 'About', heading: 'About Billy', intro: 'We make shorts.' },
    contact: { title: 'Contact', heading: 'Contact', intro: 'Say hi.' },
    shop: { title: 'Shop', heading: 'Shop', intro: 'Browse.' },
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
      messages: [
        {
          id: 'm1',
          role: 'assistant',
          content:
            'Before we wrap up, I will ask about each optional feature. Nothing turns on unless you tap Yes.\n\nWhatsApp & email enquiries\n\nShoppers tap WhatsApp or email on product pages instead of paying online.\n\nIncluded on Free.\n\nTurn this on? (Yes / No / Skip)',
          createdAt: 1,
        },
      ],
      screen: 'chat',
    })
  );
}, state);
await page.reload({ waitUntil: 'networkidle' });
await page.waitForSelector('text=WhatsApp & email', { timeout: 25000 });
await page.waitForSelector('text=Yes', { timeout: 10000 });
const optInPath = `${OUT}/onboarding-feature-consent-opt-in.png`;
await page.screenshot({ path: optInPath, fullPage: true });

const reviewState = {
  ...state,
  phase: 'review',
  featureConsent: {
    whatsapp_email_enquiries: true,
    ai_assisted_edits: true,
    online_card_checkout: false,
    newsletter_signup: true,
  },
};
await page.evaluate((s) => {
  localStorage.setItem(
    'sitebuilder_onboarding_progress_v1',
    JSON.stringify({
      version: 1,
      state: s,
      messages: [],
      screen: 'review',
    })
  );
}, reviewState);
await page.reload({ waitUntil: 'networkidle' });
await page.waitForSelector('text=Feature choices', { timeout: 20000 });
const reviewPath = `${OUT}/onboarding-feature-consent-review.png`;
await page.screenshot({ path: reviewPath, fullPage: true });

siteCfg.configured = savedConfigured;
writeFileSync(cfgPath, `${JSON.stringify(siteCfg, null, 2)}\n`);
await browser.close();
console.log(JSON.stringify({ optInPath, reviewPath }));