import { chromium } from 'playwright';
import { mkdirSync, readFileSync, writeFileSync } from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const OUT = '/opt/cursor/artifacts';
const BASE = process.env.PLAYWRIGHT_BASE_URL || 'http://localhost:3000';
const cfgPath = path.join(path.dirname(fileURLToPath(import.meta.url)), '../site-config.json');
mkdirSync(OUT, { recursive: true });

const sharedState = {
  chatLanguage: 'en',
  phase: 'brand_colors',
  companyName: 'Lantern Studio',
  brandColor: '#4F46E5',
  secondaryColor: '#818CF8',
  pricingIntroShown: true,
};

const messages = [
  { id: 'm1', role: 'assistant', content: 'Welcome', createdAt: 1 },
  { id: 'm2', role: 'user', content: 'English', createdAt: 2 },
  {
    id: 'm3',
    role: 'assistant',
    content: 'Pick brand colours using the palette picker below.',
    createdAt: 3,
  },
  ...Array.from({ length: 14 }, (_, i) => ({
    id: `fill-${i}`,
    role: i % 2 === 0 ? 'assistant' : 'user',
    content: `History line ${i + 1} — padding the thread so the colour picker sits below the fold on a 390px-wide phone.`,
    createdAt: 10 + i,
  })),
];

async function seedContext(context) {
  await context.addInitScript(() => {
    localStorage.removeItem('company_id');
  });
  await context.route('**/api/onboarding/progress**', async (route) => {
    if (route.request().method() === 'GET') {
      await route.fulfill({
        contentType: 'application/json',
        body: JSON.stringify({ configured: false }),
      });
      return;
    }
    await route.fulfill({ contentType: 'application/json', body: JSON.stringify({ ok: true }) });
  });
  const page = await context.newPage({
    viewport: { width: 390, height: 844 },
    isMobile: true,
  });
  await page.goto(`${BASE}/?e2e=1`, { waitUntil: 'domcontentloaded' });
  await page.evaluate(
    ({ state, messages }) => {
      localStorage.setItem(
        'sitebuilder_onboarding_progress_v1',
        JSON.stringify({ version: 1, state, messages, screen: 'chat' })
      );
    },
    { state: sharedState, messages }
  );
  await page.reload({ waitUntil: 'networkidle' });
  return page;
}

function scrollerLocator(page) {
  return page.locator('.min-h-0.flex-1.overflow-y-auto').first();
}

async function scrollUpAndTapColour(page) {
  await page.waitForSelector('text=Brand colours', { timeout: 20000 });
  const scroller = scrollerLocator(page);
  await scroller.waitFor({ timeout: 15000 });
  await scroller.evaluate((el) => {
    el.scrollTop = Math.min(120, Math.max(0, el.scrollHeight - el.clientHeight - 200));
    el.dispatchEvent(new Event('scroll', { bubbles: true }));
  });
  await page.waitForTimeout(250);
  await page.screenshot({
    path: `${OUT}/fix-onboarding-mobile-scroll-mid-conversation.png`,
    fullPage: true,
  });
  const scrollBefore = await scroller.evaluate((el) => el.scrollTop);
  await page.getByTitle('Ocean blue').evaluate((el) => {
    if (el instanceof HTMLElement) el.click();
  });
  await page.waitForTimeout(500);
  const scrollAfter = await scroller.evaluate((el) => el.scrollTop);
  return { scrollBefore, scrollAfter };
}

const siteBackup = readFileSync(cfgPath, 'utf8');
const siteCfg = JSON.parse(siteBackup);
const savedConfigured = siteCfg.configured;
siteCfg.configured = false;
writeFileSync(cfgPath, `${JSON.stringify(siteCfg, null, 2)}\n`);

const browser = await chromium.launch();

try {
  const page = await seedContext(await browser.newContext());
  const { scrollBefore, scrollAfter } = await scrollUpAndTapColour(page);
  await page.screenshot({
    path: `${OUT}/fix-onboarding-mobile-scroll-after-colour-tap.png`,
    fullPage: true,
  });
  console.log('scroll before/after colour tap', scrollBefore, scrollAfter);
  console.log('saved fix-onboarding-mobile-scroll-after-colour-tap.png');
  if (scrollAfter > scrollBefore + 40) {
    console.warn('WARN: scroll jumped more than 40px after colour tap');
    process.exitCode = 1;
  }
} finally {
  writeFileSync(cfgPath, siteBackup);
  await browser.close();
}