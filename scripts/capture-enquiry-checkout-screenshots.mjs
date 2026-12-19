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
const enquiryCfg = {
  ...siteCfg,
  configured: true,
  layout: siteCfg.layout || 'modern',
  billingPlanId: 'free',
  name: 'Enquiry Demo Shop',
  brandColor: '#2563EB',
  contact: {
    email: 'shop@test.co.za',
    phone: '0825551234',
  },
  featureConsent: {
    whatsapp_email_enquiries: true,
  },
};
writeFileSync(cfgPath, `${JSON.stringify(enquiryCfg, null, 2)}\n`);

const browser = await chromium.launch();
const context = await browser.newContext({ viewport: { width: 1280, height: 900 } });
const page = await context.newPage();

try {
  const sessionRes = await page.request.post(`${BASE}/api/store/cart/session`);
  const { guest_cart_token: guestToken } = await sessionRes.json();
  await page.request.post(`${BASE}/api/store/cart/items`, {
    headers: { 'X-Guest-Cart-Token': guestToken },
    data: { product_id: '00000000-0000-4000-8000-000000000301', quantity: 1 },
  });
  await page.goto(`${BASE}/checkout`, { waitUntil: 'domcontentloaded' });
  await page.evaluate(
    ({ companyId, token }) => {
      localStorage.setItem(`store_guest_cart_token_${companyId}`, token);
    },
    { companyId: enquiryCfg.companyId, token: guestToken }
  );
  await page.reload({ waitUntil: 'networkidle' });
  await page.waitForSelector('text=Send order via WhatsApp', { timeout: 20000 });
  await page.waitForSelector('text=Send order via email', { timeout: 5000 });
  await page.fill('input[placeholder="First name"]', 'Test');
  await page.fill('input[placeholder="Last name"]', 'Customer');
  await page.fill('input[placeholder="Email"]', 'buyer@example.com');
  await page.screenshot({
    path: `${OUT}/checkout-enquiry-whatsapp-email.png`,
    fullPage: true,
  });
  console.log('saved checkout-enquiry-whatsapp-email.png');
} finally {
  writeFileSync(cfgPath, backup);
  await browser.close();
}