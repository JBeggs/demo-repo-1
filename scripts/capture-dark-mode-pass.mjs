/**
 * Dark-mode evidence captures (onboarding, commerce storefront, news).
 * LABEL=after MOCK_API=true PLAYWRIGHT_BASE_URL=http://localhost:3000 node scripts/capture-dark-mode-pass.mjs
 */
import { chromium } from 'playwright';
import { mkdirSync, readFileSync, writeFileSync } from 'fs';
import path from 'path';

const OUT = '/opt/cursor/artifacts';
const BASE = process.env.PLAYWRIGHT_BASE_URL || 'http://localhost:3000';
const LABEL = process.env.LABEL || 'after';
const MOBILE = { width: 390, height: 844 };
mkdirSync(OUT, { recursive: true });

const cfgPath = path.join(process.cwd(), 'site-config.json');
const backup = readFileSync(cfgPath, 'utf8');

/** Must pass parseSiteConfig — invalid UUIDs made every "/" screenshot onboarding. */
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
  description: 'Artisan bread and pastries baked daily.',
  contact: { email: 'hello@test.co', phone: '0825550101' },
  productRefs: [
    { id: '00000000-0000-4000-8000-000000000201', slug: 'sourdough-loaf' },
  ],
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
  description: 'Local news for the valley.',
  contact: { email: 'news@test.co', phone: '0825550000' },
  productRefs: [],
  featureConsent: { storefront_cookie_notice: true },
  news: {
    coverageAreas: 'Riverside Valley',
    sections: [
      { slug: 'local', name: 'Local', color: '#B91C1C' },
      { slug: 'sport', name: 'Sport', color: '#2563EB' },
    ],
    editors: [{ slug: 'news-desk', name: 'News Desk' }],
    breakingHeadline: 'Council approves new community hall hours',
  },
};

const onboardingProgress = {
  version: 1,
  screen: 'chat',
  state: {
    phase: 'what_you_sell',
    products: [],
    chatLanguage: 'en',
    email: 'owner@test.co',
    password: 'secure-pass-12345',
    companyName: 'Valley Voice',
  },
  messages: [
    {
      id: '1',
      role: 'assistant',
      content: 'What type of site are you building?',
      createdAt: 1,
    },
  ],
};

function writeConfig(cfg) {
  writeFileSync(cfgPath, `${JSON.stringify(cfg, null, 2)}\n`);
}

async function forceDark(page) {
  await page.evaluate(() => {
    localStorage.setItem('sitebuilder-theme', 'dark');
    document.documentElement.classList.add('dark');
  });
}

async function prepareDarkPage(page, { viewport } = {}) {
  if (viewport) await page.setViewportSize(viewport);
  await forceDark(page);
}

async function assertNoHorizontalOverflow(page, label) {
  const m = await page.evaluate(() => {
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
  if (m.scrollWidth > m.clientWidth + 1 || m.maxRight > m.clientWidth + 1) {
    throw new Error(
      `Horizontal overflow at 390px dark: ${label} scrollWidth=${m.scrollWidth} clientWidth=${m.clientWidth} maxRight=${m.maxRight}`
    );
  }
}

async function snap(page, name, url, opts = {}) {
  const {
    viewport = MOBILE,
    waitFor,
    openMenu = false,
    fullPage = false,
    checkOverflow = true,
  } = opts;
  await prepareDarkPage(page, { viewport });
  const bust = `darkcap=${Date.now()}`;
  const sep = url.includes('?') ? '&' : '?';
  await page.goto(`${BASE}${url}${sep}${bust}`, { waitUntil: 'networkidle' });
  await forceDark(page);
  if (waitFor) {
    await page.waitForSelector(waitFor, { timeout: 20000 });
  }
  await page.waitForTimeout(400);
  if (openMenu) {
    const menu = page.getByRole('button', { name: /open menu/i });
    if (await menu.count()) {
      await menu.first().click();
      await page.waitForTimeout(350);
    }
  }
  if (checkOverflow && viewport.width <= 400) {
    await assertNoHorizontalOverflow(page, name);
  }
  const file = `${OUT}/dark-${LABEL}-${name}.png`;
  await page.screenshot({ path: file, fullPage });
  console.log('saved', path.basename(file));
}

const browser = await chromium.launch();
try {
  // —— Onboarding (isolated context + progress API stub) ——
  const onboardCtx = await browser.newContext();
  const onboardPage = await onboardCtx.newPage();
  await onboardPage.route('**/api/onboarding/progress', (route) =>
    route.fulfill({ status: 200, json: { configured: false } })
  );
  writeConfig({ version: 1, configured: false });
  await onboardPage.goto(`${BASE}/?e2e=1`, { waitUntil: 'domcontentloaded' });
  await onboardPage.evaluate((p) => {
    localStorage.setItem('sitebuilder_onboarding_progress_v1', JSON.stringify(p));
    localStorage.removeItem('sitebuilder_onboarding_cleared');
  }, onboardingProgress);
  await snap(onboardPage, 'onboarding-mobile-390', '/?e2e=1', {
    waitFor: 'text=/Site setup assistant|What type of site/i',
  });
  await onboardCtx.close();

  // —— Commerce storefront (fresh context, no onboarding draft) ——
  const shopCtx = await browser.newContext();
  const shopPage = await shopCtx.newPage();
  writeConfig(commerceConfig);
  await shopPage.goto(BASE, { waitUntil: 'domcontentloaded' });
  await shopPage.evaluate(() => {
    localStorage.removeItem('sitebuilder_onboarding_progress_v1');
    localStorage.setItem('storefront_cookie_ack', '1');
  });
  await snap(shopPage, 'storefront-mobile-390-home', '/', {
    waitFor: 'text=Sunrise Bakery',
  });
  await snap(shopPage, 'storefront-mobile-390-menu', '/', {
    waitFor: 'text=Sunrise Bakery',
    openMenu: true,
  });
  await snap(shopPage, 'storefront-mobile-390-product', '/shop/sourdough-loaf', {
    waitFor: 'text=/sourdough|Sunrise Bakery/i',
  });
  await shopCtx.close();

  // —— News site ——
  const newsCtx = await browser.newContext();
  const newsPage = await newsCtx.newPage();
  writeConfig(newsConfig);
  await newsPage.goto(BASE, { waitUntil: 'domcontentloaded' });
  await newsPage.evaluate(() => {
    localStorage.removeItem('sitebuilder_onboarding_progress_v1');
    localStorage.setItem('storefront_cookie_ack', '1');
  });
  await snap(newsPage, 'news-mobile-390-home', '/', {
    waitFor: 'text=Riverside Herald Demo',
  });
  await snap(newsPage, 'news-mobile-390-menu', '/', {
    waitFor: 'text=Riverside Herald Demo',
    openMenu: true,
  });
  await snap(newsPage, 'news-mobile-390-article', '/articles/community-hall-hours', {
    waitFor: 'text=/community hall|Council approves/i',
  });
  await newsCtx.close();
} finally {
  writeFileSync(cfgPath, backup);
  await browser.close();
}