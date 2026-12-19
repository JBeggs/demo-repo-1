/**
 * Pixel 5: mocked large PNG generation ships URL candidates only; tab stays alive.
 */
import { chromium, devices } from 'playwright';
import { withUnlaunchedSiteConfig } from './lib/with-unlaunched-site-config.mjs';
import { skipFirstVisitWalkthrough } from './lib/walkthrough-seen.mjs';

const BASE = process.env.PLAYWRIGHT_BASE_URL || 'http://127.0.0.1:3010';
const STORAGE_KEY = 'sitebuilder_onboarding_progress_v1';
const HEAP_LIMIT_BYTES = 120 * 1024 * 1024;
const LOCAL_STORAGE_LIMIT = 200 * 1024;

const TINY_WEBP_BYTES = Buffer.from(
  'UklGRiQAAABXRUJQVlA4IBgAAAAwAQCdASoBAAEAAQAcJaQAA3AA/vuUAAA=',
  'base64'
);

const JOB = {
  kind: 'logo',
  agentId: 'agent-mem-test',
  runId: 'run-mem-test',
  fileStem: 'shop-mem',
  modelUsed: 'composer-2.5',
  startedAt: Date.now(),
  usageKey: 'onboarding-mem-key',
};

function seed() {
  return {
    version: 1,
    state: {
      phase: 'logo',
      brandingStep: 'logo_pick',
      chatLanguage: 'en',
      billingPlanId: 'grow',
      email: 'owner@test.co.za',
      password: 'secret12',
      companyName: 'Mem Shop',
      whatYouSell: 'widgets',
      brandColor: '#4F46E5',
      logoGenerationNotes: 'minimal icon',
      generatedLogoCandidates: [
        '/api/onboarding/brand-image/candidate?set=seed&i=0&v=thumb&sig=s0',
      ],
      layoutOptionsOffered: ['modern', 'classic', 'minimal', 'bold', 'grid', 'story'],
    },
    messages: [{ id: 'a1', role: 'assistant', content: 'Pick a logo', createdAt: Date.now() }],
    screen: 'chat',
  };
}

async function installRoutes(page) {
  let polls = 0;
  let starts = 0;
  const previews = [
    '/api/onboarding/brand-image/candidate?set=mem&i=0&v=thumb&sig=a0',
    '/api/onboarding/brand-image/candidate?set=mem&i=1&v=thumb&sig=a1',
    '/api/onboarding/brand-image/candidate?set=mem&i=2&v=thumb&sig=a2',
    '/api/onboarding/brand-image/candidate?set=mem&i=3&v=thumb&sig=a3',
  ];
  const fulls = previews.map((u) => u.replace('v=thumb', 'v=full'));

  await page.route('**/api/ai/usage', (route) =>
    route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ monthlyUsed: 0, monthlyLimit: 10, creditBalance: 0 }),
    })
  );

  await page.route('**/api/onboarding/brand-image/candidate**', (route) =>
    route.fulfill({ status: 200, contentType: 'image/webp', body: TINY_WEBP_BYTES })
  );

  await page.route('**/api/onboarding/generate-images', async (route) => {
    const url = route.request().url();
    if (url.includes('/status') || route.request().method() !== 'POST') {
      await route.continue();
      return;
    }
    starts += 1;
    await route.fulfill({
      status: 202,
      contentType: 'application/json',
      body: JSON.stringify({
        ok: true,
        status: 'running',
        state: { ...seed().state, brandImageCursorJob: JOB, pendingImageGeneration: undefined },
      }),
    });
  });

  await page.route('**/api/onboarding/generate-images/status', async (route) => {
    const raw = route.request().postData() || '';
    const parsed = JSON.parse(raw);
    if (!parsed.state?.brandImageCursorJob?.agentId) {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ ok: true, status: 'running' }),
      });
      return;
    }
    polls += 1;
    if (polls < 2) {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ ok: true, status: 'running' }),
      });
      return;
    }
    const body = JSON.stringify({
      ok: true,
      status: 'done',
      imageUrls: previews,
      candidateFullUrls: fulls,
      brandImageCandidateSetId: 'mocksetmemtest01',
      state: {
        ...seed().state,
        brandImageCursorJob: undefined,
        brandingStep: 'logo_pick',
        generatedLogoCandidates: previews,
        brandImageCandidateSetId: 'mocksetmemtest01',
      },
    });
    if (body.length > 40_000) {
      throw new Error(`done payload still too large: ${body.length}`);
    }
    await route.fulfill({ status: 200, contentType: 'application/json', body });
  });

  return () => ({ polls, starts });
}

async function main() {
  await withUnlaunchedSiteConfig(async () => {
  const browser = await chromium.launch();
  const context = await browser.newContext({ ...devices['Pixel 5'] });
  await skipFirstVisitWalkthrough(context);
    const page = await context.newPage();
  const getMetrics = await installRoutes(page);

  await page.addInitScript(
    ({ key, payload }) => {
      localStorage.setItem(key, JSON.stringify(payload));
    },
    { key: STORAGE_KEY, payload: seed() }
  );

  await page.goto(`${BASE}/`, { waitUntil: 'networkidle', timeout: 60_000 });
  await page.waitForSelector('[data-testid="onboarding-chat-card"]', { timeout: 60_000 });
  await page.waitForSelector('button:has-text("Regenerate options")', { timeout: 30_000 });
  const startPost = page.waitForResponse(
    (res) =>
      res.request().method() === 'POST' &&
      res.url().includes('/api/onboarding/generate-images') &&
      !res.url().includes('/status'),
    { timeout: 45_000 }
  );
  await page.click('button:has-text("Regenerate options")');
  await page.getByRole('button', { name: /Skip, surprise me/i }).click({ timeout: 30_000 });
  await startPost;
  await page.waitForSelector('button:has-text("Regenerate options")', { timeout: 45_000 });
  const { polls: pollCount, starts: startCount } = getMetrics();
  if (startCount < 1) {
    throw new Error(`expected generate-images start, got ${startCount}`);
  }
  if (pollCount < 2) {
    throw new Error(`expected status polls after regenerate, got ${pollCount}`);
  }
  if ((await page.locator('[data-testid="onboarding-brand-image-error"]').count()) > 0) {
    throw new Error(await page.locator('[data-testid="onboarding-brand-image-error"]').innerText());
  }

  const storageBytes = await page.evaluate((key) => {
    const raw = localStorage.getItem(key) || '';
    return new TextEncoder().encode(raw).length;
  }, STORAGE_KEY);
  if (storageBytes > LOCAL_STORAGE_LIMIT) {
    throw new Error(`localStorage progress too large: ${storageBytes} bytes`);
  }

  const heap = await page.evaluate(() => performance.memory?.usedJSHeapSize ?? 0);
  if (heap > HEAP_LIMIT_BYTES) {
    throw new Error(`JS heap too high: ${heap}`);
  }

  const crashed = await page.locator('text=This page couldn').count();
  if (crashed > 0) throw new Error('Chrome crash page detected');

  console.log(`ok pixel-5-brand-image-memory localStorage=${storageBytes} heap=${heap}`);
  await browser.close();
  });
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});