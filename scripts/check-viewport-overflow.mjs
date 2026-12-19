/**
 * Playwright check: no horizontal overflow at mobile widths (dark) on storefront routes.
 * MOCK_API=true PLAYWRIGHT_BASE_URL=http://127.0.0.1:3010 node scripts/check-viewport-overflow.mjs
 */
import { chromium } from 'playwright';
import { readFileSync, writeFileSync } from 'fs';
import path from 'path';

const BASE = process.env.PLAYWRIGHT_BASE_URL || 'http://127.0.0.1:3010';
const VIEWPORTS = [
  { width: 320, height: 700 },
  { width: 375, height: 812 },
  { width: 390, height: 844 },
  { width: 414, height: 896 },
];
const cfgPath = path.join(process.cwd(), 'site-config.json');
const backup = readFileSync(cfgPath, 'utf8');

const commerceConfig = {
  version: 1,
  configured: true,
  companyId: '00000000-0000-4000-8000-000000000101',
  companySlug: 'demo-bakery',
  billingPlanId: 'grow',
  layout: 'modern',
  siteMode: 'commerce',
  brandColor: '#6366f1',
  secondaryColor: '#312e81',
  logoUrl: '',
  name: 'Sunrise Bakery',
  tagline: 'Fresh every morning',
  description: 'Artisan bread daily.',
  contact: { email: 'hello@test.co' },
  productRefs: [{ id: '00000000-0000-4000-8000-000000000201', slug: 'sourdough-loaf' }],
  featureConsent: {
    storefront_cookie_notice: true,
    storefront_faq_page: true,
    storefront_shipping_page: true,
    storefront_returns_page: true,
    storefront_privacy_page: true,
    storefront_terms_page: true,
    storefront_about_page: true,
  },
};

const newsConfig = {
  version: 1,
  configured: true,
  companyId: '00000000-0000-4000-8000-000000000901',
  companySlug: 'riverside-demo',
  billingPlanId: 'news',
  layout: 'modern',
  siteMode: 'news',
  brandColor: '#B91C1C',
  secondaryColor: '#1E3A8A',
  logoUrl: '',
  name: 'Riverside Herald Demo',
  description: 'Local news.',
  contact: { email: 'news@test.co' },
  productRefs: [],
  featureConsent: {},
  news: {
    coverageAreas: 'Riverside Valley',
    sections: [{ slug: 'local', name: 'Local', color: '#B91C1C' }],
    editors: [{ slug: 'desk', name: 'News Desk' }],
    breakingHeadline: 'Council approves new community hall hours for youth programmes',
  },
};

const COMMERCE_ROUTES = [
  { path: '/', wait: 'header >> text=Sunrise Bakery' },
  { path: '/shop', wait: 'main h1' },
  { path: '/about', wait: 'main h1' },
  { path: '/shop/sourdough-loaf', wait: 'main h1' },
  { path: '/login', wait: 'h1' },
  { path: '/signup', wait: 'h1' },
  { path: '/faq', wait: 'main h1' },
  { path: '/privacy', wait: 'main h1' },
  { path: '/terms', wait: 'main h1' },
  { path: '/shipping', wait: 'main h1' },
  { path: '/returns', wait: 'main h1' },
];

const NEWS_ROUTES = [
  { path: '/', wait: 'header >> text=Riverside Herald Demo' },
  { path: '/articles/community-hall-hours', wait: 'main h1' },
  { path: '/category/local', wait: 'main h1' },
];

function selectorFor(el) {
  const testId = el.getAttribute?.('data-testid');
  if (testId) return `[data-testid="${testId}"]`;
  if (el.id) return `#${el.id}`;
  const tag = el.tagName?.toLowerCase() || 'unknown';
  const cls =
    typeof el.className === 'string'
      ? el.className.trim().split(/\s+/).filter(Boolean).slice(0, 3).join('.')
      : '';
  return cls ? `${tag}.${cls}` : tag;
}

async function measureLayout(page) {
  return page.evaluate(() => {
    const doc = document.documentElement;
    let maxRight = 0;
    const walk = (el) => {
      const r = el.getBoundingClientRect();
      if (r.width > 0 && r.height > 0) maxRight = Math.max(maxRight, r.right);
      for (const c of el.children) walk(c);
    };
    walk(document.body);
    return {
      scrollWidth: doc.scrollWidth,
      clientWidth: doc.clientWidth,
      innerWidth: window.innerWidth,
      maxRight: Math.round(maxRight),
    };
  });
}

async function findWorstOffender(page) {
  return page.evaluate(() => {
    const vw = document.documentElement.clientWidth;
    let worst = null;
    const walk = (el) => {
      const r = el.getBoundingClientRect();
      if (r.width > 0 && r.height > 0 && r.right > vw + 1) {
        if (!worst || r.right > worst.right) {
          const testId = el.getAttribute('data-testid');
          const id = el.id;
          const tag = el.tagName.toLowerCase();
          const cls =
            typeof el.className === 'string'
              ? el.className.trim().split(/\s+/).filter(Boolean).slice(0, 4).join('.')
              : '';
          let selector = tag;
          if (id) selector = `#${id}`;
          else if (testId) selector = `[data-testid="${testId}"]`;
          else if (cls) selector = `${tag}.${cls}`;
          worst = {
            selector,
            width: Math.round(r.width),
            right: Math.round(r.right),
            clientWidth: vw,
          };
        }
      }
      for (const c of el.children) walk(c);
    };
    walk(document.body);
    return worst;
  });
}

async function assertNoOverflow(page, label) {
  const m = await measureLayout(page);
  const bad =
    m.scrollWidth > m.clientWidth + 1 || m.maxRight > m.clientWidth + 1;
  if (bad) {
    const offender = await findWorstOffender(page);
    const detail = offender
      ? ` worstOffender=${offender.selector} width=${offender.width} right=${offender.right}`
      : '';
    throw new Error(
      `horizontal overflow: ${label} scrollWidth=${m.scrollWidth} clientWidth=${m.clientWidth} maxRight=${m.maxRight}${detail}`
    );
  }
  return m;
}

async function visit(page, cfg, route, viewport, waitFor) {
  writeFileSync(cfgPath, `${JSON.stringify(cfg, null, 2)}\n`);
  await page.setViewportSize(viewport);
  await page.goto(`${BASE}${route.path}?v=${Date.now()}`, { waitUntil: 'domcontentloaded' });
  await page.evaluate(() => {
    localStorage.removeItem('sitebuilder_onboarding_progress_v1');
    localStorage.setItem('storefront_cookie_ack', '1');
  });
  await page.goto(`${BASE}${route.path}?v=${Date.now()}-b`, { waitUntil: 'networkidle' });
  await page.evaluate(() => {
    localStorage.setItem('sitebuilder-theme', 'dark');
    document.documentElement.classList.add('dark');
  });
  await page.reload({ waitUntil: 'networkidle' });
  if (waitFor) await page.waitForSelector(waitFor, { timeout: 60_000 });
  const label = `${route.path} @${viewport.width}px`;
  const metrics = await assertNoOverflow(page, label);
  console.log(label, JSON.stringify(metrics));
}

const browser = await chromium.launch();
let passed = 0;
try {
  const page = await browser.newPage();
  for (const viewport of VIEWPORTS) {
    for (const route of COMMERCE_ROUTES) {
      await visit(page, commerceConfig, route, viewport, route.wait);
      passed += 1;
    }
    for (const route of NEWS_ROUTES) {
      await visit(page, newsConfig, route, viewport, route.wait);
      passed += 1;
    }
  }
  console.log(`ok: ${passed} storefront viewport checks passed (commerce + news, ${VIEWPORTS.length} widths)`);
} finally {
  writeFileSync(cfgPath, backup);
  await browser.close();
}