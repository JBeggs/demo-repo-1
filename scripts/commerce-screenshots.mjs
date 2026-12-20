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
  logoUrl: 'https://placehold.co/120x120/png?text=SB',
  name: 'Sunrise Bakery',
  description: 'Artisan bread and pastries baked daily in Cape Town.',
  contact: { email: 'hello@sunrisebakery.test', phone: '+27 21 555 0101' },
  productRefs: [],
  commerce: {
    paymentProviders: ['cash', 'yoco', 'payfast'],
    flatRateShippingZar: 89,
    collectionEnabled: true,
    courierGuyRates: false,
  },
  seo: {
    siteTitle: 'Sunrise Bakery — Fresh daily',
    metaDescription: 'Sourdough, croissants, and neighbourhood favourites in Cape Town.',
    noIndex: false,
  },
  analytics: { vercelAnalytics: false },
  integrations: {
    calcomUrl: '',
    newsletterProvider: 'none',
  },
  publishedAt: new Date().toISOString(),
};

async function snap(page, name) {
  const file = path.join(ARTIFACTS, name);
  await page.screenshot({ path: file, fullPage: true });
  console.log('saved', file);
}

async function main() {
  writeFileSync(
    path.join(process.cwd(), 'site-config.json'),
    JSON.stringify(storefrontConfig, null, 2)
  );

  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });

  await page.request.put(`${BASE}/api/store/cart`, {
    data: {
      lines: [
        {
          productId: '1',
          slug: 'sourdough-loaf',
          name: 'Sourdough Loaf',
          price: '65.00',
          quantity: 1,
        },
      ],
    },
  });

  await page.goto(`${BASE}/shop`, { waitUntil: 'networkidle' });
  await page.waitForTimeout(800);
  await page.getByRole('button', { name: /cart/i }).click().catch(() => {});
  await snap(page, 'commerce-cart-drawer.png');

  await page.goto(`${BASE}/checkout`, { waitUntil: 'networkidle' });
  await page.waitForTimeout(800);
  await snap(page, 'commerce-checkout.png');

  await page.request.post(`${BASE}/api/store/checkout`, {
    data: {
      customer: { firstName: 'Sam', lastName: 'Demo', email: 'sam@example.com', phone: '0820000000' },
      shippingAddress: { street: '1 Main Rd', city: 'Cape Town', postalCode: '8001', country: 'ZA' },
      deliveryMethod: 'collect',
      paymentMethod: 'cash',
    },
  });
  await page.request.post(`${BASE}/api/store/contact`, {
    data: { payload: { name: 'Alex', email: 'alex@example.com', message: 'Wholesale enquiry' } },
  });

  await page.goto(`${BASE}/owner?mockOwner=1`, { waitUntil: 'networkidle' });
  await page.waitForTimeout(1500);
  await page.getByRole('button', { name: 'Orders' }).click();
  await page.waitForTimeout(600);
  await snap(page, 'commerce-owner-orders.png');

  await page.getByRole('button', { name: 'Leads' }).click();
  await page.waitForTimeout(600);
  await snap(page, 'commerce-owner-leads.png');

  await page.getByRole('button', { name: 'Commerce & SEO' }).click();
  await page.waitForTimeout(600);
  await snap(page, 'commerce-owner-seo-panel.png');

  await browser.close();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});