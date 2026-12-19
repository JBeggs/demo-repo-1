import { chromium } from 'playwright';
import fs from 'fs';
import path from 'path';

const BASE = process.env.BASE_URL || 'http://localhost:3000';
const ARTIFACTS = '/opt/cursor/artifacts';

const companyId = 'c6aa332b-24b6-490a-8fbb-2342a7740426';

const mockCategories = {
  success: true,
  data: [
    {
      id: '11111111-1111-1111-1111-111111111111',
      name: 'Apparel',
      slug: 'apparel',
      description: '',
    },
    {
      id: '22222222-2222-2222-2222-222222222222',
      name: 'Home',
      slug: 'home',
      description: '',
    },
  ],
};

const mockProducts = {
  success: true,
  data: [
    {
      id: 'p1',
      name: 'Linen Throw',
      description: 'Soft neutral throw',
      price: '499.00',
      image: 'https://placehold.co/200x200?text=Linen',
      image_thumbnail: 'https://placehold.co/200x200?text=Linen',
      category: mockCategories.data[1].id,
      category_name: 'Home',
      status: 'active',
      in_stock: true,
      stock_quantity: 12,
    },
    {
      id: 'p2',
      name: 'Canvas Tote',
      description: 'Everyday tote bag',
      price: '199.00',
      image: 'https://placehold.co/200x200?text=Tote',
      image_thumbnail: 'https://placehold.co/200x200?text=Tote',
      category: mockCategories.data[0].id,
      category_name: 'Apparel',
      status: 'active',
      in_stock: true,
      stock_quantity: 25,
    },
  ],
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
  const method = route.request().method();

    if (url.includes('/auth/refresh')) {
      return fulfillJson(route, { access: 'demo', refresh: 'demo' });
    }
    if (url.includes('/v1/companies/me')) {
      return fulfillJson(route, {
        id: companyId,
        slug: 'everloom',
        name: 'Everloom',
        brand_color: '#2563EB',
        currency: 'ZAR',
        status: 'active',
      });
    }
    if (url.includes('/v1/categories/')) {
      return fulfillJson(route, mockCategories);
    }
    if (url.match(/\/v1\/products\/\?/) || url.endsWith('/v1/products/') && method === 'GET') {
      return fulfillJson(route, mockProducts);
    }
    if (url.includes('/v1/products/images/upload/')) {
      return fulfillJson(route, {
        success: true,
        data: {
          id: 'img-1',
          url: 'https://placehold.co/600x600?text=Upload',
          thumbnail_url: 'https://placehold.co/200x200?text=Upload',
        },
      });
    }
    if (url.includes('/v1/products/') && method === 'POST') {
      return fulfillJson(route, { success: true, data: mockProducts.data[0] });
    }
    return fulfillJson(route, { success: true, data: [] });
  });
}

async function seedSession(page) {
  await page.addInitScript(
    ({ cid }) => {
      localStorage.setItem(
        'auth_tokens',
        JSON.stringify({ access: 'demo-token', refresh: 'demo-refresh' })
      );
      localStorage.setItem('company_id', cid);
      localStorage.setItem(
        'auth_session_meta',
        JSON.stringify({ isCompanyOwner: true, profileRole: 'business_owner' })
      );
    },
    { cid: companyId }
  );
}

async function main() {
  if (!fs.existsSync(ARTIFACTS)) fs.mkdirSync(ARTIFACTS, { recursive: true });

  const browser = await chromium.launch({ headless: true });

  const desktop = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  await mockApi(desktop);
  await seedSession(desktop);
  await desktop.goto(`${BASE}/products`, { waitUntil: 'networkidle', timeout: 60000 });
  await desktop.waitForTimeout(800);
  await desktop.screenshot({
    path: path.join(ARTIFACTS, 'products-page-quick-add-desktop.png'),
    fullPage: true,
  });
  await desktop.getByRole('button', { name: 'All products' }).click();
  await desktop.waitForTimeout(500);
  await desktop.screenshot({
    path: path.join(ARTIFACTS, 'products-page-list-desktop.png'),
    fullPage: true,
  });
  await desktop.getByRole('button', { name: 'Bulk add' }).click();
  await desktop.waitForTimeout(400);
  await desktop.screenshot({
    path: path.join(ARTIFACTS, 'products-page-bulk-desktop.png'),
    fullPage: true,
  });

  const mobile = await browser.newPage({ viewport: { width: 390, height: 844 } });
  await mockApi(mobile);
  await seedSession(mobile);
  await mobile.goto(`${BASE}/products`, { waitUntil: 'networkidle', timeout: 60000 });
  await mobile.waitForTimeout(600);
  await mobile.screenshot({
    path: path.join(ARTIFACTS, 'products-page-mobile.png'),
    fullPage: true,
  });

  const wizard = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  await mockApi(wizard);
  await seedSession(wizard);
  await wizard.goto(`${BASE}/wizard`, { waitUntil: 'networkidle', timeout: 60000 });
  await wizard.waitForTimeout(500);
  for (let i = 0; i < 3; i += 1) {
    const next = wizard.getByRole('button', { name: 'Next Step' });
    if (await next.isVisible()) await next.click();
    await wizard.waitForTimeout(350);
  }
  await wizard.screenshot({
    path: path.join(ARTIFACTS, 'wizard-products-step-desktop.png'),
    fullPage: true,
  });

  await browser.close();
  console.log('Saved product screenshots to', ARTIFACTS);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});