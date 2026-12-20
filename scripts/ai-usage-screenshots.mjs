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
  logoUrl: '',
  name: 'Sunrise Bakery',
  description: 'Demo store',
  contact: { email: 'hello@test.com' },
  productRefs: [],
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

  await page.goto(`${BASE}/owner?mockOwner=1`, { waitUntil: 'networkidle' });
  await page.waitForTimeout(1500);
  await snap(page, 'ai-usage-widget.png');

  await page.evaluate(() => {
    localStorage.setItem(
      'auth_tokens',
      JSON.stringify({ access: 'mock-access', refresh: 'mock-refresh' })
    );
    localStorage.setItem('company_id', '00000000-0000-4000-8000-000000000101');
  });

  await page.request.patch(`${BASE}/api/owner/ai-usage`, {
    headers: {
      Authorization: 'Bearer mock-access',
      'X-Company-Id': '00000000-0000-4000-8000-000000000101',
      'Content-Type': 'application/json',
    },
    data: { monthlyUsed: 10, creditBalance: 0 },
  });

  await page.goto(`${BASE}/owner?mockOwner=1`, { waitUntil: 'networkidle' });
  await page.getByRole('button', { name: 'AI editor' }).click();
  await page.waitForTimeout(800);

  await page.evaluate(() => {
    localStorage.setItem(
      'auth_tokens',
      JSON.stringify({ access: 'mock-access', refresh: 'mock-refresh' })
    );
    localStorage.setItem('company_id', '00000000-0000-4000-8000-000000000101');
  });

  await page.getByRole('button', { name: 'AI editor' }).click();
  await page.getByRole('button', { name: /Indigo/i }).first().click();
  await page.waitForTimeout(1500);
  await snap(page, 'ai-out-of-credits.png');

  await browser.close();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});