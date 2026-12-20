import { chromium } from 'playwright';
import fs from 'fs';
import path from 'path';

const BASE = process.env.BASE_URL || 'http://localhost:3000';
const ARTIFACTS = '/opt/cursor/artifacts';
const companyId = 'c6aa332b-24b6-490a-8fbb-2342a7740426';

const mockJob = {
  success: true,
  data: {
    mock: true,
    repoFullName: 'JBeggs/site-everloom',
    branch: 'publish-mock',
    commitSha: 'abc1234',
    vercelProjectId: 'prj_mock',
    vercelProjectName: 'site-everloom',
    deploymentId: `dpl_mock_${Date.now()}`,
    liveUrl: 'https://site-everloom.vercel.app',
    steps: [
      { id: 'repo', label: 'GitHub repository', state: 'done', detail: 'JBeggs/site-everloom' },
      { id: 'branch', label: 'Publish branch', state: 'done', detail: 'publish-mock' },
      { id: 'commit', label: 'Site config commit', state: 'done', detail: 'abc1234' },
      { id: 'merge', label: 'Merge to main', state: 'done', detail: 'main' },
      { id: 'vercel_project', label: 'Vercel project', state: 'done', detail: 'site-everloom' },
      { id: 'vercel_env', label: 'Environment variables', state: 'done' },
      { id: 'deploy', label: 'Deployment', state: 'running', detail: 'Building on Vercel…' },
      { id: 'live', label: 'Live site', state: 'pending' },
    ],
  },
};

function fulfillJson(route, body, status = 200) {
  return route.fulfill({ status, contentType: 'application/json', body: JSON.stringify(body) });
}

async function mockRoutes(page) {
  await page.route('**/3pillars.pythonanywhere.com/api/**', async (route) => {
    const url = route.request().url();
    if (url.includes('/auth/refresh')) return fulfillJson(route, { access: 'demo', refresh: 'demo' });
    if (url.includes('/v1/companies/me')) {
      return fulfillJson(route, {
        id: companyId,
        slug: 'everloom',
        name: 'Everloom',
        is_owner: true,
        brand_color: '#2563EB',
        email: 'hello@everloom.example',
      });
    }
    if (url.includes('/v1/public/') && url.includes('/products')) {
      return fulfillJson(route, {
        results: [
          {
            id: 'p1',
            name: 'Linen Throw',
            price: '499.00',
            image: 'https://placehold.co/400x400?text=Linen',
            category_name: 'Home',
          },
        ],
      });
    }
    if (url.includes('/v1/public/') && url.includes('/categories')) {
      return fulfillJson(route, { results: [{ id: 'c1', name: 'Home', slug: 'home' }] });
    }
    return fulfillJson(route, {});
  });

  await page.route('**/api/publish**', async (route) => {
    if (route.request().method() === 'POST') {
      return fulfillJson(route, mockJob);
    }
    if (route.request().url().includes('/status')) {
      return fulfillJson(route, {
        success: true,
        data: {
          deploymentId: mockJob.data.deploymentId,
          readyState: 'READY',
          liveUrl: mockJob.data.liveUrl,
          building: false,
          ready: true,
        },
      });
    }
    return fulfillJson(route, {});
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

  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  await mockRoutes(page);
  await seedSession(page);
  await page.goto(`${BASE}/settings`, { waitUntil: 'networkidle', timeout: 60000 });
  await page.waitForTimeout(500);
  await page.getByRole('button', { name: /Publish site|Update live site/ }).click();
  await page.waitForTimeout(1200);
  await page.screenshot({
    path: path.join(ARTIFACTS, 'publish-progress-desktop.png'),
    fullPage: true,
  });

  const store = await browser.newPage({ viewport: { width: 390, height: 844 } });
  await store.addInitScript(() => {
    window.__STOREFRONT_DEMO__ = true;
  });
  await mockRoutes(store);
  await seedSession(store);
  await store.goto(`${BASE}/demo-store`, { waitUntil: 'networkidle', timeout: 60000 });
  await store.waitForTimeout(600);
  await store.screenshot({
    path: path.join(ARTIFACTS, 'storefront-demo-mobile.png'),
    fullPage: true,
  });

  await browser.close();
  console.log('Saved publish screenshots to', ARTIFACTS);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});