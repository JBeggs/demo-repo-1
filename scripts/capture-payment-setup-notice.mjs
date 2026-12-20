/**
 * Mobile screenshot of owner dashboard payment setup notice.
 * MOCK_API=true npm run start  →  node scripts/capture-payment-setup-notice.mjs
 */
import { chromium } from 'playwright';
import { readFileSync, writeFileSync } from 'node:fs';

const BASE = process.env.PLAYWRIGHT_BASE_URL || 'http://localhost:3010';
const cfgPath = 'site-config.json';
const backup = readFileSync(cfgPath, 'utf8');
const cfg = JSON.parse(backup);
const companyId = cfg.companyId || 'a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11';
cfg.configured = true;
cfg.companyId = companyId;
cfg.billingPlanId = cfg.billingPlanId || 'start';
cfg.name = cfg.name || 'Demo Bakery';
cfg.layout = cfg.layout || 'modern';
cfg.brandColor = cfg.brandColor || '#112233';
cfg.description = cfg.description || 'Test bakery';
cfg.contact = cfg.contact || { email: 'owner@test.co' };
cfg.productRefs = cfg.productRefs || [];
cfg.featureConsent = {
  online_card_checkout: true,
  whatsapp_email_enquiries: true,
};
cfg.commerce = {
  paymentProviders: ['cash', 'yoco', 'payfast'],
  onlineCheckoutEnabled: true,
  flatRateShippingZar: 0,
  collectionEnabled: true,
  courierGuyRates: false,
  whatsappEmailEnquiriesEnabled: true,
};
writeFileSync(cfgPath, `${JSON.stringify(cfg, null, 2)}\n`);

const browser = await chromium.launch();
const page = await browser.newPage({
  viewport: { width: 390, height: 844 },
  colorScheme: 'dark',
});
await page.addInitScript((id) => {
  localStorage.setItem('auth_tokens', JSON.stringify({ access: 'mock-access', refresh: 'mock' }));
  localStorage.setItem('company_id', id);
}, companyId);
await page.goto(`${BASE}/owner?mockOwner=1`, { waitUntil: 'networkidle' });
await page.waitForSelector('text=Finish setting up online payments', { timeout: 15000 });
const out = '/opt/cursor/artifacts/owner-payment-setup-notice-mobile.png';
await page.screenshot({ path: out, fullPage: false });
console.log('saved', out);
await browser.close();
writeFileSync(cfgPath, backup);