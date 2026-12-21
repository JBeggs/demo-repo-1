/**
 * Playwright: optional extras grid scroll + continue reachable at mobile/desktop, light/dark.
 * MOCK_API=true PLAYWRIGHT_BASE_URL=http://localhost:3000 node scripts/check-onboarding-optional-extras-scroll.mjs
 */
import { chromium } from 'playwright';
import { readFileSync, writeFileSync } from 'fs';
import path from 'path';
import { skipFirstVisitWalkthrough } from './lib/walkthrough-seen.mjs';

const BASE = process.env.PLAYWRIGHT_BASE_URL || 'http://127.0.0.1:3010';
const cfgPath = path.join(process.cwd(), 'site-config.json');
const backup = readFileSync(cfgPath, 'utf8');

const VIEWPORTS = [
  { name: 'android-chrome', width: 360, height: 652 },
  { name: 'mobile', width: 390, height: 844 },
  { name: 'desktop-narrow', width: 830, height: 844 },
];

function optionalExtrasProgress() {
  return {
    version: 1,
    screen: 'chat',
    state: {
      phase: 'feature_consent',
      chatLanguage: 'en',
      email: 'owner@test.co.za',
      firstName: 'Owner',
      lastName: 'Test',
      password: 'secretpass12',
      companyName: 'Sunrise Bakery',
      whatYouSell: 'Fresh bread',
      description: 'Artisan bakery',
      billingPlanId: 'free',
      productsSkipped: true,
      brandColor: '#4F46E5',
      secondaryColor: '#818CF8',
      brandColorsConfirmed: true,
      layoutConfirmed: true,
      layout: 'modern',
      addressLine: '12 Main Rd, Cape Town, 8001',
      contactEmail: 'owner@test.co.za',
      contactPhoneSkipped: true,
      social: {},
      contextSkipped: {
        target_customers: true,
        tone: true,
        usp: true,
        service_area: true,
        hours: true,
        social: true,
        cta: true,
      },
      pageContentSkipped: { about: true, contact: true, shop: true },
      featureConsent: {},
    },
    messages: [
      {
        id: 'a1',
        role: 'assistant',
        content: 'Optional extras for your site — pick below.',
        createdAt: 1,
      },
    ],
  };
}

async function assertAndroidChromeLayout(page, label) {
  await page.waitForSelector('[data-testid="onboarding-optional-extras"]', { timeout: 20000 });
  const metrics = await page.evaluate(() => {
    const scrollEl = document.querySelector('[data-testid="onboarding-optional-extras-scroll"]');
    const firstCard = document.querySelector('[data-testid^="onboarding-optional-extra-"]');
    const buttons = Array.from(document.querySelectorAll('button')).filter((b) => {
      const t = (b.textContent || '').trim();
      return t === 'Skip for now' || t === 'Save my choices';
    });
    if (!scrollEl || !firstCard || buttons.length < 2) {
      return { ok: false, reason: 'missing elements' };
    }
    const scrollRect = scrollEl.getBoundingClientRect();
    const firstTitle = firstCard.querySelector('p.font-semibold');
    const titleRect = (firstTitle || firstCard).getBoundingClientRect();
    const titleVisible =
      titleRect.top >= scrollRect.top - 2 && titleRect.bottom <= scrollRect.bottom + 2;
    const buttonHeights = buttons.map((b) => b.getBoundingClientRect().height);
    const minButtonHeight = Math.min(...buttonHeights);
    return {
      ok:
        scrollRect.height >= 160 &&
        titleVisible &&
        minButtonHeight >= 44,
      scrollHeight: scrollRect.height,
      titleVisible,
      buttonHeights,
      minButtonHeight,
    };
  });
  if (!metrics.ok) {
    throw new Error(`${label}: android layout check failed ${JSON.stringify(metrics)}`);
  }
  console.log(label, JSON.stringify(metrics));
}

async function assertExtrasReachable(page, label) {
  await page.waitForSelector('[data-testid="onboarding-optional-extras"]', { timeout: 20000 });
  const scroll = page.locator('[data-testid="onboarding-optional-extras-scroll"]');
  await scroll.evaluate((el) => {
    el.scrollTop = el.scrollHeight;
  });
  await page.waitForTimeout(150);

  const metrics = await page.evaluate(() => {
    const last = document.querySelector('[data-optional-extra-last="true"]');
    const cont = document.querySelector('[data-testid="onboarding-optional-extras-continue"]');
    const scrollEl = document.querySelector('[data-testid="onboarding-optional-extras-scroll"]');
    if (!last || !cont || !scrollEl) {
      return { ok: false, reason: 'missing elements' };
    }
    const scrollRect = scrollEl.getBoundingClientRect();
    const lastRect = last.getBoundingClientRect();
    const contRect = cont.getBoundingClientRect();
    const vh = window.innerHeight;
    const lastInScroll =
      lastRect.top >= scrollRect.top - 2 &&
      lastRect.bottom <= scrollRect.bottom + 2;
    const continueVisible =
      contRect.top >= 0 &&
      contRect.bottom <= vh + 1 &&
      contRect.height > 0;
  const scrollable = scrollEl.scrollHeight > scrollEl.clientHeight + 4;
    return {
      ok: lastInScroll && continueVisible,
      lastInScroll,
      continueVisible,
      scrollable,
      scrollClient: scrollEl.clientHeight,
      scrollHeight: scrollEl.scrollHeight,
    };
  });

  if (!metrics.ok) {
    throw new Error(`${label}: extras not reachable ${JSON.stringify(metrics)}`);
  }
  if (metrics.scrollHeight > metrics.scrollClient + 40 && !metrics.lastInScroll) {
    throw new Error(`${label}: scroll area did not reveal last card`);
  }
  console.log(label, JSON.stringify(metrics));
}

async function runViewport(browser, viewport, theme) {
  const page = await browser.newPage();
  await skipFirstVisitWalkthrough(page);
  try {
    writeFileSync(cfgPath, `${JSON.stringify({ version: 1, configured: false }, null, 2)}\n`);
    await page.setViewportSize(viewport);
    const progress = optionalExtrasProgress();
    await page.goto(`${BASE}/?e2e=1&v=${Date.now()}`, { waitUntil: 'domcontentloaded' });
    await page.evaluate(
      ({ p, themeName }) => {
        localStorage.setItem('sitebuilder_onboarding_progress_v1', JSON.stringify(p));
        localStorage.removeItem('sitebuilder_onboarding_cleared');
        localStorage.setItem('sitebuilder-theme', themeName);
        if (themeName === 'dark') document.documentElement.classList.add('dark');
        else document.documentElement.classList.remove('dark');
      },
      { p: progress, themeName: theme }
    );
    await page.reload({ waitUntil: 'networkidle' });
    const label = `${viewport.name}-${theme}`;
    if (viewport.name === 'android-chrome') {
      await assertAndroidChromeLayout(page, label);
    }
    await assertExtrasReachable(page, label);
  } finally {
    await page.close();
  }
}

const browser = await chromium.launch();
try {
  for (const vp of VIEWPORTS) {
    await runViewport(browser, vp, 'light');
    await runViewport(browser, vp, 'dark');
  }
  console.log('ok: optional extras last card + continue reachable');
} finally {
  writeFileSync(cfgPath, backup);
  await browser.close();
}