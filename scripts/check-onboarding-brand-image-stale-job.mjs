/**
 * Stale session/local brand image jobs must not block a new logo start (instant poll fail).
 * PLAYWRIGHT_BASE_URL=http://127.0.0.1:3000 node scripts/check-onboarding-brand-image-stale-job.mjs
 */
import { chromium, devices } from 'playwright';
import { withUnlaunchedSiteConfig } from './lib/with-unlaunched-site-config.mjs';
import { skipFirstVisitWalkthrough } from './lib/walkthrough-seen.mjs';

const BASE = process.env.PLAYWRIGHT_BASE_URL || 'http://127.0.0.1:3010';
const STORAGE_KEY = 'sitebuilder_onboarding_progress_v1';
const SESSION_KEY = 'sitebuilder_onboarding_brand_image_job_v1';

const STALE_JOB = {
  kind: 'logo',
  agentId: 'agent-stale',
  runId: 'run-stale',
  fileStem: 'shop-stale',
  modelUsed: 'composer-2.5',
  startedAt: Date.now() - 120_000,
  usageKey: 'stale-key',
};

function seed() {
  return {
    version: 1,
    updatedAt: Date.now(),
    revision: 1,
    state: {
      phase: 'logo',
      brandingStep: 'logo_pick',
      chatLanguage: 'en',
      companyName: 'Stale Job Shop',
      whatYouSell: 'widgets',
      brandColor: '#4F46E5',
      pendingImageGeneration: 'logo',
      brandImageCursorJob: STALE_JOB,
      brandImageGenerationStartedAt: STALE_JOB.startedAt,
    },
    messages: [{ id: 'a1', role: 'assistant', content: 'Generating logo', createdAt: Date.now() }],
    screen: 'chat',
  };
}

async function main() {
  await withUnlaunchedSiteConfig(async () => {
  const browser = await chromium.launch();
  const context = await browser.newContext({
    ...devices['iPhone 6'],
    locale: 'en-US',
  });
  await skipFirstVisitWalkthrough(context);
    const page = await context.newPage();
  let startCount = 0;

  await page.route('**/api/onboarding/progress', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ configured: false, draft: null }),
    });
  });

  await page.route('**/api/ai/usage', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ monthlyUsed: 0, monthlyLimit: 10, creditBalance: 0, available: true }),
    });
  });

  await page.route('**/api/onboarding/generate-images', async (route) => {
    const url = route.request().url();
    if (url.includes('/status') || route.request().method() !== 'POST') {
      await route.continue();
      return;
    }
    startCount += 1;
    const parsed = JSON.parse(route.request().postData() || '{}');
    if (parsed.state?.brandImageCursorJob) {
      throw new Error('stale job must not be sent on start POST');
    }
    await route.fulfill({
      status: 202,
      contentType: 'application/json',
      body: JSON.stringify({
        ok: true,
        status: 'running',
        state: {
          brandImageCursorJob: {
            kind: 'logo',
            agentId: 'agent-new',
            runId: 'run-new',
            fileStem: 'shop-new',
            modelUsed: 'composer-2.5',
            startedAt: Date.now(),
            usageKey: 'new-key',
          },
        },
      }),
    });
  });

  await page.route('**/api/onboarding/generate-images/status', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ ok: true, status: 'running', runStatus: 'RUNNING' }),
    });
  });

  const persisted = seed();
  await page.addInitScript(
    ({ STORAGE_KEY, SESSION_KEY, persisted, staleJob }) => {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(persisted));
      sessionStorage.setItem(SESSION_KEY, JSON.stringify(staleJob));
    },
    { STORAGE_KEY, SESSION_KEY, persisted, staleJob: STALE_JOB }
  );
  const startWait = page.waitForResponse(
    (res) =>
      res.request().method() === 'POST' &&
      res.url().includes('/api/onboarding/generate-images') &&
      !res.url().includes('/status'),
    { timeout: 45_000 }
  );
  await page.goto(`${BASE}/`, { waitUntil: 'networkidle' });
  await page.waitForSelector('[data-testid="onboarding-chat-card"]', { timeout: 60_000 });
  await startWait.catch(async () => {
    throw new Error(`start POST count=${startCount}`);
  });

  if (startCount < 1) {
    throw new Error('expected generate-images start after clearing stale job');
  }
  console.log('ok stale brand image job cleared and fresh start fired');
  await browser.close();
  });
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});