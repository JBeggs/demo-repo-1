import { chromium } from 'playwright';
import path from 'path';
import { writeFileSync } from 'fs';

const ARTIFACTS = '/opt/cursor/artifacts';
const BASE = process.env.SCREENSHOT_BASE || 'http://127.0.0.1:3000';

const storefrontConfig = {
  version: Date.now(),
  configured: true,
  companyId: '00000000-0000-4000-8000-000000000101',
  companySlug: 'demo-bakery',
  layout: 'modern',
  brandColor: '#2563EB',
  name: 'Sunrise Bakery',
  description: 'Fresh bread daily.',
  contact: { email: 'hello@test.co', phone: '+2711', addressLine: '12 Main' },
  productRefs: [],
};

async function run() {
  writeFileSync(
    path.join(process.cwd(), 'site-config.json'),
    JSON.stringify(storefrontConfig, null, 2)
  );

  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });

  await page.goto(`${BASE}/`, { waitUntil: 'networkidle' });
  await page.waitForTimeout(800);
  await page.screenshot({
    path: path.join(ARTIFACTS, 'storefront-header-logged-out.png'),
    fullPage: false,
  });

  await page.goto(`${BASE}/account/signup`, { waitUntil: 'networkidle' });
  await page.waitForTimeout(500);
  await page.screenshot({
    path: path.join(ARTIFACTS, 'customer-signup-page.png'),
    fullPage: true,
  });

  await page.goto(`${BASE}/shop`, { waitUntil: 'networkidle' });
  await page.getByRole('button', { name: /cart/i }).click().catch(() => undefined);
  await page.waitForTimeout(400);
  await page.goto(`${BASE}/checkout`, { waitUntil: 'networkidle' });
  await page.waitForTimeout(600);
  await page.screenshot({
    path: path.join(ARTIFACTS, 'checkout-account-options.png'),
    fullPage: true,
  });

  await page.goto(`${BASE}/account/signup`, { waitUntil: 'networkidle' });
  await page.locator('input').nth(0).fill('Jody');
  await page.locator('input').nth(1).fill('Customer');
  await page.locator('input[type="email"]').fill('jody.buyer@example.com');
  await page.locator('input').nth(3).fill('+27821234567');
  await page.locator('input[type="password"]').fill('SecurePass123!');
  await page.getByRole('button', { name: /sign up/i }).click();
  await page.waitForTimeout(1500);

  await page.goto(`${BASE}/`, { waitUntil: 'networkidle' });
  await page.waitForTimeout(800);
  await page.screenshot({
    path: path.join(ARTIFACTS, 'storefront-header-logged-in.png'),
    fullPage: false,
  });

  await browser.close();
}

run().catch((e) => {
  console.error(e);
  process.exit(1);
});