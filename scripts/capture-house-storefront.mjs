/**
 * House-style storefront + onboarding feature screenshots.
 * PLAYWRIGHT_BASE_URL=http://localhost:3000 node scripts/capture-house-storefront.mjs
 */
import { chromium } from 'playwright';
import { mkdirSync, readFileSync, writeFileSync } from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const OUT = '/opt/cursor/artifacts';
const BASE = process.env.PLAYWRIGHT_BASE_URL || 'http://localhost:3000';
const cfgPath = path.join(path.dirname(fileURLToPath(import.meta.url)), '../site-config.json');
mkdirSync(OUT, { recursive: true });

const backup = readFileSync(cfgPath, 'utf8');
const baseCfg = JSON.parse(backup);

const demoCfg = {
  ...baseCfg,
  configured: true,
  name: 'Golden Karoo Honey',
  tagline: 'RAW · LOCAL · SMALL BATCH',
  description: 'Small-batch honey and pantry goods from the Karoo.',
  brandColor: '#B45309',
  secondaryColor: '#F59E0B',
  heroImageUrl: '/images/brand/hero-banner.png',
  layout: 'modern',
  companySlug: 'golden-karoo-honey',
  featureConsent: {
    whatsapp_email_enquiries: true,
    storefront_about_page: true,
    storefront_shipping_page: true,
    storefront_faq_page: true,
    storefront_privacy_page: true,
    storefront_terms_page: true,
    storefront_community_band: true,
    storefront_cookie_notice: true,
  },
  policyPages: {
    shipping: { body: '# Shipping\n\nWe confirm delivery details when you order.\n\nEmail: honey@example.co.za' },
    faq: { body: '# FAQ\n\n**How do I order?**\nAdd items to your cart and checkout.' },
    privacy: { body: '# Privacy\n\nWe use your details to fulfil orders only.' },
    terms: { body: '# Terms\n\nPrices and availability may change.' },
  },
  contact: { email: 'hello@karoo.test', phone: '082 555 1234', addressLine: '12 Market St, Graaff-Reinet' },
  social: { instagram: 'https://instagram.com/example' },
};

async function shot(page, name, viewport) {
  await page.setViewportSize(viewport);
  await page.goto(BASE + page._urlPath, { waitUntil: 'networkidle' });
  const file = `${OUT}/${name}.png`;
  await page.screenshot({ path: file, fullPage: name.includes('homepage') });
  console.log('saved', path.basename(file));
}

const browser = await chromium.launch();
try {
  writeFileSync(cfgPath, `${JSON.stringify(demoCfg, null, 2)}\n`);
  for (const mode of ['desktop', 'mobile-390']) {
    const viewport = mode === 'desktop' ? { width: 1280, height: 900 } : { width: 390, height: 844 };
    const page = await browser.newPage();
    page._urlPath = '/';
    await shot(page, `house-homepage-${mode}`, viewport);
    page._urlPath = '/';
    await page.setViewportSize(viewport);
    await page.goto(`${BASE}/`, { waitUntil: 'networkidle' });
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
    await page.screenshot({ path: `${OUT}/house-footer-${mode}.png` });
    console.log('saved', `house-footer-${mode}.png`);
    page._urlPath = '/shop/sourdough-loaf';
    await shot(page, `house-product-${mode}`, viewport);
    page._urlPath = '/shipping';
    await shot(page, `house-policy-shipping-${mode}`, viewport);
    await page.close();
  }
  const headerPage = await browser.newPage({ viewport: { width: 1280, height: 400 } });
  await headerPage.goto(`${BASE}/`, { waitUntil: 'networkidle' });
  await headerPage.screenshot({ path: `${OUT}/house-header-desktop.png`, clip: { x: 0, y: 0, width: 1280, height: 220 } });
  console.log('saved house-header-desktop.png');
  await headerPage.close();

  const onboard = await browser.newPage({ viewport: { width: 1280, height: 900 } });
  writeFileSync(cfgPath, `${JSON.stringify({ ...demoCfg, configured: false }, null, 2)}\n`);
  const progress = {
    version: 1,
    screen: 'chat',
    state: {
      companyName: demoCfg.name,
      phase: 'optional_extras',
      chatLanguage: 'en',
      featureConsent: { whatsapp_email_enquiries: true },
      email: 'owner@test.co.za',
    },
    messages: [],
  };
  await onboard.goto(`${BASE}/`, { waitUntil: 'domcontentloaded' });
  await onboard.evaluate((p) => {
    localStorage.setItem('sitebuilder_onboarding_progress_v1', JSON.stringify(p));
    localStorage.removeItem('sitebuilder_onboarding_cleared');
  }, progress);
  await onboard.reload({ waitUntil: 'networkidle' });
  await onboard.waitForSelector('text=Optional extras for your site', { timeout: 15000 });
  await onboard.waitForTimeout(400);
  await onboard.screenshot({
    path: `${OUT}/house-onboarding-optional-extras-desktop.png`,
    fullPage: false,
  });
  console.log('saved house-onboarding-optional-extras-desktop.png');
} finally {
  writeFileSync(cfgPath, backup);
  await browser.close();
}