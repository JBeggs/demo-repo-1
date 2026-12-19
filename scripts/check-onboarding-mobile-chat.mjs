/**
 * Onboarding chat layout at multiple viewports: visible first message, tall message area, no overflow.
 * PLAYWRIGHT_BASE_URL=http://127.0.0.1:3001 npm run test:onboarding-mobile-chat
 */
import { chromium, webkit } from 'playwright';
import { mkdirSync, writeFileSync } from 'fs';
import path from 'path';
import { withUnlaunchedSiteConfig } from './lib/with-unlaunched-site-config.mjs';
import { skipFirstVisitWalkthrough } from './lib/walkthrough-seen.mjs';

const BASE = process.env.PLAYWRIGHT_BASE_URL || 'http://127.0.0.1:3010';
const ARTIFACTS = process.env.ONBOARDING_MOBILE_ARTIFACTS || '/opt/cursor/artifacts';
/** Item 30 limits hint (~3% viewport on 320px); was 0.55 before limits line. */
const MIN_MSG_AREA_RATIO = 0.52;

const VIEWPORTS = [
  { width: 320, height: 568, name: 'iphone-se' },
  { width: 375, height: 667, name: 'iphone-6' },
  { width: 414, height: 736, name: 'iphone-8-plus' },
  { width: 768, height: 1024, name: 'ipad-portrait' },
  { width: 1280, height: 800, name: 'laptop-1280' },
  { width: 1440, height: 900, name: 'desktop-1440' },
  { width: 1920, height: 1080, name: 'desktop-1920' },
];

async function measureOverflow(page) {
  return page.evaluate(() => {
    const doc = document.documentElement;
    const body = document.body;
    return {
      docScrollWidth: doc.scrollWidth,
      docClientWidth: doc.clientWidth,
      bodyScrollWidth: body.scrollWidth,
      bodyClientWidth: body.clientWidth,
    };
  });
}

async function measureLayout(page) {
  return page.evaluate(() => {
    const scroll = document.querySelector('[data-testid="onboarding-messages-scroll"]');
    const msg = document.querySelector('[data-testid="onboarding-first-assistant-message"]');
    const vh = window.innerHeight;
    if (!scroll || !msg) return { ok: false, reason: 'missing_elements' };
    const sr = scroll.getBoundingClientRect();
    const mr = msg.getBoundingClientRect();
    const tol = 2;
    const msgAreaRatio = sr.height / vh;
    return {
      visible:
        mr.top >= sr.top - tol && mr.bottom <= sr.bottom + tol,
      msgAreaHeight: sr.height,
      viewportHeight: vh,
      msgAreaRatio,
      scrollTop: scroll.scrollTop,
    };
  });
}

async function runViewport(browser, vp) {
  const context = await browser.newContext({
    viewport: { width: vp.width, height: vp.height },
    colorScheme: 'dark',
  });
  await skipFirstVisitWalkthrough(context);
    const page = await context.newPage();
  await page.goto(`${BASE}/`, { waitUntil: 'networkidle' });
  await page.waitForSelector('[data-testid="onboarding-chat-card"]', { timeout: 60_000 });
  await page.waitForSelector('[data-testid="onboarding-first-assistant-message"]', {
    timeout: 60_000,
  });
  await page.waitForTimeout(400);

  const overflow = await measureOverflow(page);
  const layout = await measureLayout(page);

  if (vp.width <= 414) {
    mkdirSync(ARTIFACTS, { recursive: true });
    const shot = path.join(ARTIFACTS, `onboarding-mobile-chat-${vp.width}x${vp.height}.png`);
    await page.screenshot({ path: shot, fullPage: false });
    writeFileSync(
      path.join(ARTIFACTS, 'onboarding-mobile-chat-375x667-after.meta.json'),
      JSON.stringify({ overflow, layout }, null, 2)
    );
    console.log('screenshot:', shot);
  }

  if (vp.name === 'desktop-1440') {
    mkdirSync(ARTIFACTS, { recursive: true });
    const shot = path.join(ARTIFACTS, 'onboarding-chat-1440x900-after.png');
    await page.screenshot({ path: shot, fullPage: false });
    writeFileSync(
      path.join(ARTIFACTS, 'onboarding-chat-1440x900-after.meta.json'),
      JSON.stringify({ overflow, layout }, null, 2)
    );
    console.log('screenshot:', shot);
  }

  await context.close();

  const overflowBad =
    overflow.docScrollWidth > overflow.docClientWidth + 1 ||
    overflow.bodyScrollWidth > overflow.bodyClientWidth + 1;

  if (overflowBad) {
    throw new Error(
      `${vp.name} horizontal overflow: doc ${overflow.docScrollWidth}/${overflow.docClientWidth} body ${overflow.bodyScrollWidth}/${overflow.bodyClientWidth}`
    );
  }
  if (!layout.visible) {
    throw new Error(`${vp.name} first assistant not fully visible: ${JSON.stringify(layout)}`);
  }
  if (layout.msgAreaRatio < MIN_MSG_AREA_RATIO - 0.01) {
    throw new Error(
      `${vp.name} message area ${(layout.msgAreaRatio * 100).toFixed(1)}% of viewport (need >= ${MIN_MSG_AREA_RATIO * 100}%)`
    );
  }
  console.log(
    `ok ${vp.name} ${vp.width}x${vp.height} msgArea=${(layout.msgAreaRatio * 100).toFixed(1)}%`
  );
}

async function main() {
  await withUnlaunchedSiteConfig(async () => {
  const engines = [
    { label: 'chromium', launch: () => chromium.launch() },
    ...(process.env.SKIP_WEBKIT === '1'
      ? []
      : [{ label: 'webkit', launch: () => webkit.launch() }]),
  ];
  for (const engine of engines) {
    let browser;
    try {
      browser = await engine.launch();
    } catch (launchErr) {
      console.warn(`skip ${engine.label}: ${launchErr.message || launchErr}`);
      continue;
    }
    try {
      for (const vp of VIEWPORTS.filter((v) => v.width <= 414)) {
        console.log(`engine=${engine.label}`);
        await runViewport(browser, vp);
      }
      for (const vp of VIEWPORTS.filter((v) => v.width > 414)) {
        if (engine.label !== 'chromium') continue;
        await runViewport(browser, vp);
      }
      console.log(`onboarding chat viewport layout OK (${engine.label})`);
    } finally {
      await browser.close();
    }
  }
  });
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});