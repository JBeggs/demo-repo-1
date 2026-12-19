import { chromium } from 'playwright';
import { readFileSync, writeFileSync } from 'fs';
import path from 'path';

const OUT = '/opt/cursor/artifacts';
const BASE = process.env.PLAYWRIGHT_BASE_URL || 'http://localhost:3000';
const MOBILE = { width: 390, height: 844 };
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
  contact: { email: 'hello@test.co', phone: '0825550101' },
  productRefs: [{ id: '00000000-0000-4000-8000-000000000201', slug: 'sourdough-loaf' }],
  featureConsent: { storefront_cookie_notice: true },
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
  tagline: 'Trusted local journalism',
  description: 'Local news.',
  contact: { email: 'news@test.co', phone: '0825550000' },
  productRefs: [],
  featureConsent: { storefront_cookie_notice: true },
  news: {
    coverageAreas: 'Riverside Valley',
    sections: [{ slug: 'local', name: 'Local', color: '#B91C1C' }],
    editors: [{ slug: 'desk', name: 'News Desk' }],
    breakingHeadline: 'Council approves new community hall hours for youth programmes',
  },
};

async function measure(page) {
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
      maxRight: Math.round(maxRight),
    };
  });
}

async function snap(ctx, cfg, shots) {
  writeFileSync(cfgPath, `${JSON.stringify(cfg, null, 2)}\n`);
  const page = await ctx.newPage();
  await page.setViewportSize(MOBILE);
  for (const { name, url, menu } of shots) {
    await page.goto(`${BASE}${url}?v=${Date.now()}`, { waitUntil: 'networkidle' });
    await page.evaluate(() => {
      localStorage.setItem('sitebuilder-theme', 'dark');
      document.documentElement.classList.add('dark');
      localStorage.setItem('storefront_cookie_ack', '1');
    });
    await page.reload({ waitUntil: 'networkidle' });
    await page.waitForTimeout(400);
    if (menu) {
      const btn = page.getByRole('button', { name: /open menu/i });
      if (await btn.count()) await btn.first().click();
    }
    const m = await measure(page);
    console.log(name, JSON.stringify(m));
    await page.screenshot({ path: `${OUT}/dark-${name}.png` });
    console.log('saved', name);
  }
  await page.close();
}

const browser = await chromium.launch();
try {
  const ctx = await browser.newContext();
  await snap(ctx, commerceConfig, [
    { name: 'fix3-storefront-home', url: '/' },
    { name: 'fix3-storefront-menu', url: '/', menu: true },
    { name: 'fix3-storefront-product', url: '/shop/sourdough-loaf' },
  ]);
  await snap(ctx, newsConfig, [
    { name: 'fix3-news-home', url: '/' },
    { name: 'fix3-news-menu', url: '/', menu: true },
    { name: 'fix3-news-article', url: '/articles/community-hall-hours' },
  ]);
} finally {
  writeFileSync(cfgPath, backup);
  await browser.close();
}