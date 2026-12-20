/**
 * Live owner products list: production Next + real 3pillars API.
 * Requires: OWNER_EMAIL, OWNER_PASSWORD, OWNER_COMPANY_ID (defaults to Happy Hen QA company).
 * Optional: PLAYWRIGHT_BASE_URL (default http://127.0.0.1:3020)
 */
import { chromium } from 'playwright';
import { mkdirSync } from 'fs';

const API = process.env.NEXT_PUBLIC_API_URL || 'https://3pillars.pythonanywhere.com/api';
const BASE = process.env.PLAYWRIGHT_BASE_URL || 'http://127.0.0.1:3020';
const COMPANY_ID =
  process.env.OWNER_COMPANY_ID || '8ed3d1ba-a139-4b5b-a1ed-e247613cd7e1';
const EMAIL = process.env.OWNER_EMAIL;
const PASSWORD = process.env.OWNER_PASSWORD;

async function loginOwner() {
  const res = await fetch(`${API}/auth/login/`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: EMAIL, password: PASSWORD }),
  });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(`login failed (${res.status}): ${JSON.stringify(body).slice(0, 200)}`);
  }
  const access =
    body.access || body.tokens?.access || body.data?.access || body.data?.tokens?.access;
  const refresh =
    body.refresh || body.tokens?.refresh || body.data?.refresh || body.data?.tokens?.refresh;
  if (!access) throw new Error('login response missing access token');
  return { access, refresh: refresh || '' };
}

async function fetchOwnerProductCount(access) {
  const res = await fetch(`${API}/v1/products/`, {
    headers: {
      Authorization: `Bearer ${access}`,
      'X-Company-Id': COMPANY_ID,
      Accept: 'application/json',
    },
  });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(`products API failed (${res.status}): ${JSON.stringify(body).slice(0, 300)}`);
  }
  const data = body.data;
  if (Array.isArray(data)) return data.length;
  if (data && Array.isArray(data.results)) return data.results.length;
  if (Array.isArray(body.results)) return body.results.length;
  return 0;
}

async function main() {
  if (!EMAIL || !PASSWORD) {
    console.error(
      'skip: set OWNER_EMAIL and OWNER_PASSWORD for live owner products verification'
    );
    process.exit(2);
  }

  const tokens = await loginOwner();
  const apiCount = await fetchOwnerProductCount(tokens.access);
  console.log(`backend products for company ${COMPANY_ID}: ${apiCount}`);
  if (apiCount === 0) {
    throw new Error('backend returned zero products — cannot verify UI');
  }

  mkdirSync('/opt/cursor/artifacts', { recursive: true });
  const browser = await chromium.launch();
  const page = await browser.newPage();
  await page.addInitScript(
    ({ access, refresh, companyId }) => {
      localStorage.setItem('auth_tokens', JSON.stringify({ access, refresh }));
      localStorage.setItem('company_id', companyId);
    },
    { access: tokens.access, refresh: tokens.refresh, companyId: COMPANY_ID }
  );

  await page.goto(`${BASE}/products`, { waitUntil: 'networkidle', timeout: 120_000 });
  const title = page.locator('text=/Products \\(\\d+\\)/').first();
  await title.waitFor({ timeout: 60_000 });
  const label = await title.innerText();
  const uiCount = Number(label.match(/\((\d+)\)/)?.[1] ?? '0');
  await page.screenshot({ path: '/opt/cursor/artifacts/owner-products-live-list.png', fullPage: true });
  await browser.close();

  console.log(`UI products count: ${uiCount} (${label})`);
  if (uiCount < 1) {
    throw new Error('owner /products UI shows zero products');
  }
  console.log('owner products live verification OK');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});