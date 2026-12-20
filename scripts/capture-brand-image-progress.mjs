/**
 * Screenshot onboarding logo-generation waiting UI (mobile + desktop).
 * PLAYWRIGHT_BASE_URL=http://localhost:3000 node scripts/capture-brand-image-progress.mjs
 */
import { chromium } from 'playwright';
import { mkdirSync, readFileSync, writeFileSync } from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const OUT = '/opt/cursor/artifacts';
const BASE = process.env.PLAYWRIGHT_BASE_URL || 'http://localhost:3000';
const cfgPath = path.join(path.dirname(fileURLToPath(import.meta.url)), '../site-config.json');
mkdirSync(OUT, { recursive: true });

const backup = readFileSync(cfgPath, 'utf8');

const startedAt = Date.now() - 5_000;

const progress = {
  version: 1,
  screen: 'chat',
  state: {
    phase: 'brand_colors',
    products: [],
    layoutOptionsOffered: ['modern', 'classic', 'minimal', 'bold', 'grid', 'story'],
    companyName: 'Golden Karoo Honey',
    brandingStep: 'logo_intro',
    chatLanguage: 'en',
    email: 'owner@test.co.za',
    brandColor: '#B45309',
    whatYouSell: 'Honey and pantry goods',
    pendingImageGeneration: 'logo',
    brandImageGenerationStartedAt: startedAt,
    brandImageCursorJob: {
      kind: 'logo',
      agentId: 'bc-demo-agent',
      runId: 'run-demo',
      fileStem: 'golden-karoo-honey-demo',
      modelUsed: 'composer-2.5',
      startedAt,
      usageKey: 'demo-usage',
    },
  },
  messages: [
    {
      id: 'm0',
      role: 'user',
      content: '__gen_logo__',
      createdAt: startedAt - 3000,
    },
    {
      id: 'm1',
      role: 'assistant',
      content:
        'Generating your logo — this can take up to a minute, please wait…\n\nEach AI image generation uses one of your monthly AI edits (3 free on Free).',
      createdAt: startedAt - 2000,
    },
  ],
};

writeFileSync(
  cfgPath,
  JSON.stringify(
    {
      ...JSON.parse(backup),
      configured: false,
      name: 'Golden Karoo Honey',
    },
    null,
    2
  )
);

const browser = await chromium.launch();
try {
  for (const [name, viewport] of [
    ['onboarding-logo-waiting-mobile.png', { width: 390, height: 844 }],
    ['onboarding-logo-waiting-desktop.png', { width: 1280, height: 900 }],
  ]) {
    const page = await browser.newPage({ viewport });
    await page.route('**/api/onboarding/generate-images/status', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ ok: true, status: 'running', state: progress.state }),
      });
    });
    await page.route('**/api/onboarding/generate-images', async (route) => {
      await route.fulfill({
        status: 202,
        contentType: 'application/json',
        body: JSON.stringify({ ok: true, status: 'running', state: progress.state }),
      });
    });
    await page.goto(`${BASE}/?e2e=1`, { waitUntil: 'domcontentloaded' });
    await page.evaluate((p) => {
      localStorage.setItem('sitebuilder_onboarding_progress_v1', JSON.stringify(p));
      localStorage.removeItem('sitebuilder_onboarding_cleared');
    }, progress);
    await page.reload({ waitUntil: 'networkidle' });
    await page.waitForSelector('text=Generating your logos', { timeout: 15000 });
    await page.screenshot({ path: `${OUT}/${name}`, fullPage: false });
    console.log(`saved ${name}`);
    await page.close();
  }
} finally {
  writeFileSync(cfgPath, backup);
  await browser.close();
}