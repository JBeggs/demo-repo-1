/**
 * Route screenshots + production API smoke tests.
 * Run: node scripts/capture-and-test.mjs (dev server on :3000)
 */
import { chromium } from 'playwright';
import fs from 'fs';
import path from 'path';

const BASE_URL = process.env.BASE_URL || 'http://localhost:3000';
const API_URL = process.env.API_URL || 'https://3pillars.pythonanywhere.com/api';
const ARTIFACTS = '/opt/cursor/artifacts';

const mockCompany = {
  id: '00000000-0000-4000-8000-000000000001',
  slug: 'demo-store',
  name: 'Demo Store',
  description: 'A sample business for UI preview',
  email: 'demo@example.com',
  brand_color: '#2563EB',
  logo_url: '',
  currency: 'ZAR',
  timezone: 'Africa/Johannesburg',
  language: 'en',
  address_country: 'ZA',
  status: 'trial',
  plan: 'free',
  created_at: '2025-01-01T00:00:00Z',
  updated_at: '2025-01-01T00:00:00Z',
};

const publicRoutes = [
  { path: '/', name: 'landing' },
  { path: '/login', name: 'login' },
  { path: '/signup', name: 'signup' },
];

const authedRoutes = [
  { path: '/dashboard', name: 'dashboard' },
  { path: '/composer', name: 'composer' },
  { path: '/calendar', name: 'calendar' },
  { path: '/preview', name: 'preview' },
  { path: '/settings', name: 'settings' },
];

const wizardSteps = [
  'wizard-step-1-company',
  'wizard-step-2-branding',
  'wizard-step-3-products',
  'wizard-step-4-shipping',
  'wizard-step-5-complete',
];

const viewports = [
  { width: 1440, height: 900, suffix: 'desktop' },
  { width: 390, height: 844, suffix: 'mobile' },
];

if (!fs.existsSync(ARTIFACTS)) {
  fs.mkdirSync(ARTIFACTS, { recursive: true });
}

async function apiTest(name, fn) {
  try {
    const result = await fn();
    return { name, ok: true, ...result };
  } catch (err) {
    return { name, ok: false, error: err.message };
  }
}

async function runApiTests() {
  const results = [];
  const ts = Date.now();
  const email = `e2e-${ts}@example.com`;
  const password = 'TestPass123!';
  const username = `e2e_${ts}`;

  results.push(
    await apiTest('POST /auth/check-registration-email/', async () => {
      const res = await fetch(`${API_URL}/auth/check-registration-email/`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      });
      const data = await res.json();
      return { status: res.status, data };
    })
  );

  results.push(
    await apiTest('POST /auth/register/', async () => {
      const res = await fetch(`${API_URL}/auth/register/`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          username,
          email,
          password,
          password_confirm: password,
          company_name: `E2E Co ${ts}`,
          company_email: email,
          first_name: 'E2E',
          last_name: 'Test',
        }),
      });
      const data = await res.json();
      return { status: res.status, okHttp: res.ok, companyId: data.company?.id, data };
    })
  );

  const reg = results[results.length - 1];
  const companyId = reg.companyId;

  results.push(
    await apiTest('POST /auth/login/ (unverified new user)', async () => {
      const res = await fetch(`${API_URL}/auth/login/`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      return { status: res.status, data };
    })
  );

  results.push(
    await apiTest('PATCH /v1/companies/{id}/ (no token)', async () => {
      if (!companyId) throw new Error('No company id from register');
      const res = await fetch(`${API_URL}/v1/companies/${companyId}/`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: 'Should Not Work' }),
      });
      const data = await res.json().catch(() => ({}));
      return { status: res.status, data };
    })
  );

  results.push(
    await apiTest('GET /v1/companies/me/ (no token)', async () => {
      const res = await fetch(`${API_URL}/v1/companies/me/`);
      const data = await res.json().catch(() => ({}));
      return { status: res.status, data };
    })
  );

  results.push(
    await apiTest('POST /news/media/ (no token)', async () => {
      const form = new FormData();
      form.append('file', new Blob(['x'], { type: 'image/png' }), 'test.png');
      const res = await fetch(`${API_URL}/news/media/`, { method: 'POST', body: form });
      const data = await res.json().catch(() => ({}));
      return { status: res.status, data };
    })
  );

  return { results, credentials: { email, password, companyId } };
}

function setupAuthMocks(page) {
  const fulfillJson = (route, body, status = 200) =>
    route.fulfill({
      status,
      contentType: 'application/json',
      body: JSON.stringify(body),
    });

  page.route('**/3pillars.pythonanywhere.com/api/**', async (route) => {
    const url = route.request().url();
    if (url.includes('/auth/refresh')) {
      return fulfillJson(route, {
        access: 'ui-preview-token',
        refresh: 'ui-preview-refresh',
      });
    }
    if (url.includes('/v1/companies/me')) {
      return fulfillJson(route, mockCompany);
    }
    if (url.includes('/v1/products')) {
      return fulfillJson(route, { results: [] });
    }
    if (url.includes('/v1/categories')) {
      return fulfillJson(route, { results: [] });
    }
    if (url.includes('/v1/companies/') && route.request().method() === 'PATCH') {
      return fulfillJson(route, { ...mockCompany, name: 'Demo Store (saved)' });
    }
    return fulfillJson(route, {});
  });
}

async function seedAuth(page) {
  await page.addInitScript((companyId) => {
    localStorage.setItem(
      'auth_tokens',
      JSON.stringify({ access: 'ui-preview-token', refresh: 'ui-preview-refresh' })
    );
    localStorage.setItem('company_id', companyId);
  }, mockCompany.id);
}

async function captureScreenshots() {
  const browser = await chromium.launch({ headless: true });
  const shots = [];

  for (const vp of viewports) {
    const context = await browser.newContext({
      viewport: { width: vp.width, height: vp.height },
    });
    const page = await context.newPage();

    for (const route of publicRoutes) {
      const file = path.join(ARTIFACTS, `${route.name}-${vp.suffix}.png`);
      await page.goto(`${BASE_URL}${route.path}`, { waitUntil: 'networkidle', timeout: 60000 });
      await page.waitForTimeout(400);
      await page.screenshot({ path: file, fullPage: true });
      shots.push(file);
    }

    setupAuthMocks(page);
    await seedAuth(page);

    for (const route of authedRoutes) {
      const file = path.join(ARTIFACTS, `${route.name}-${vp.suffix}.png`);
      await page.goto(`${BASE_URL}${route.path}`, { waitUntil: 'networkidle', timeout: 60000 });
      await page.waitForTimeout(500);
      await page.screenshot({ path: file, fullPage: true });
      shots.push(file);
    }

    await page.goto(`${BASE_URL}/wizard`, { waitUntil: 'networkidle', timeout: 60000 });
    await page.getByRole('heading', { name: 'Website Builder Wizard' }).waitFor({
      timeout: 15000,
    });
    for (let i = 0; i < wizardSteps.length; i++) {
      const file = path.join(ARTIFACTS, `${wizardSteps[i]}-${vp.suffix}.png`);
      await page.waitForTimeout(400);
      await page.screenshot({ path: file, fullPage: true });
      shots.push(file);
      if (i < wizardSteps.length - 1) {
        const next = page.getByRole('button', { name: /Next Step|Finish Setup/ });
        await next.waitFor({ state: 'visible', timeout: 10000 });
        await next.click();
        await page.waitForTimeout(700);
      }
    }

    await context.close();
  }

  await browser.close();
  return shots;
}

async function main() {
  console.log('API tests...');
  const { results } = await runApiTests();
  for (const r of results) {
    const icon = r.ok ? 'OK' : 'FAIL';
    const status = r.status !== undefined ? ` HTTP ${r.status}` : '';
    console.log(`[${icon}] ${r.name}${status}`);
    if (r.error) console.log(`      ${r.error}`);
  }

  console.log('\nScreenshots...');
  const shots = await captureScreenshots();
  console.log(`Captured ${shots.length} files in ${ARTIFACTS}`);

  fs.writeFileSync(
    path.join(ARTIFACTS, 'api-test-results.json'),
    JSON.stringify({ testedAt: new Date().toISOString(), results }, null, 2)
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});