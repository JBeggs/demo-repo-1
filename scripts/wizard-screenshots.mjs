import { chromium } from 'playwright';
import fs from 'fs';
import path from 'path';

const BASE = process.env.BASE_URL || 'http://localhost:3000';
const ARTIFACTS = '/opt/cursor/artifacts';
const everloom = {
  id: 'c6aa332b-24b6-490a-8fbb-2342a7740426',
  slug: 'everloom',
  name: 'Everloom',
  description: 'Established retailer',
  email: 'hello@everloom.example',
  phone: '+27 11 000 0000',
  brand_color: '#2563EB',
  logo_url: '',
  address_street: '1 Main Rd',
  address_city: 'Johannesburg',
  address_country: 'ZA',
  currency: 'ZAR',
  timezone: 'Africa/Johannesburg',
  language: 'en',
  status: 'active',
  plan: 'basic',
  created_at: '2024-01-01T00:00:00Z',
  updated_at: '2024-01-01T00:00:00Z',
};

function fulfillJson(route, body, status = 200) {
  return route.fulfill({
    status,
    contentType: 'application/json',
    body: JSON.stringify(body),
  });
}

async function mockApi(page) {
  await page.route('**/3pillars.pythonanywhere.com/api/**', async (route) => {
    const url = route.request().url();
    if (url.includes('/auth/refresh')) {
      return fulfillJson(route, { access: 'demo', refresh: 'demo' });
    }
    if (url.includes('/v1/companies/me')) {
      return fulfillJson(route, everloom);
    }
    return fulfillJson(route, {});
  });
}

async function seedSession(page, { canManage }) {
  await page.addInitScript(
    ({ companyId, canManageUser }) => {
      localStorage.setItem(
        'auth_tokens',
        JSON.stringify({ access: 'demo-token', refresh: 'demo-refresh' })
      );
      localStorage.setItem('company_id', companyId);
      localStorage.setItem(
        'auth_session_meta',
        JSON.stringify({
          isCompanyOwner: canManageUser,
          profileRole: canManageUser ? 'business_owner' : 'user',
        })
      );
    },
    { companyId: everloom.id, canManageUser: canManage }
  );
}

async function main() {
  if (!fs.existsSync(ARTIFACTS)) fs.mkdirSync(ARTIFACTS, { recursive: true });

  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  await mockApi(page);

  await seedSession(page, { canManage: true });
  await page.goto(`${BASE}/wizard`, { waitUntil: 'networkidle', timeout: 60000 });
  await page.waitForTimeout(600);
  await page.screenshot({
    path: path.join(ARTIFACTS, 'wizard-edit-review-desktop.png'),
    fullPage: true,
  });

  await page.fill('input[name="phone"]', '+27 11 111 2222');
  await page.getByRole('button', { name: 'Save changes' }).click();
  await page.waitForTimeout(400);
  await page.screenshot({
    path: path.join(ARTIFACTS, 'wizard-confirm-dialog-desktop.png'),
    fullPage: true,
  });

  await browser.close();

  const browser2 = await chromium.launch({ headless: true });
  const page2 = await browser2.newPage({ viewport: { width: 1440, height: 900 } });
  await mockApi(page2);
  await seedSession(page2, { canManage: false });
  await page2.goto(`${BASE}/wizard`, { waitUntil: 'networkidle', timeout: 60000 });
  await page2.waitForTimeout(600);
  await page2.screenshot({
    path: path.join(ARTIFACTS, 'wizard-read-only-desktop.png'),
    fullPage: true,
  });
  await browser2.close();

  console.log('Saved wizard screenshots to', ARTIFACTS);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});