/**
 * Mobile brand-image: slim POST body with huge local draft, regenerate path, no instant false error.
 * PLAYWRIGHT_BASE_URL=http://127.0.0.1:3001 node scripts/check-onboarding-brand-image-mobile-resilience.mjs
 */
import { chromium, devices } from 'playwright';
import { withUnlaunchedSiteConfig } from './lib/with-unlaunched-site-config.mjs';
import { skipFirstVisitWalkthrough } from './lib/walkthrough-seen.mjs';

const BASE = process.env.PLAYWRIGHT_BASE_URL || 'http://127.0.0.1:3010';
const STORAGE_KEY = 'sitebuilder_onboarding_progress_v1';
const HUGE = `data:image/jpeg;base64,${'A'.repeat(3_000_000)}`;

const TINY_PNG =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';

function mockJob() {
  return {
    kind: 'logo',
    agentId: 'agent-mobile-test',
    runId: 'run-mobile-test',
    fileStem: 'shop-abcd',
    modelUsed: 'composer-2.5',
    startedAt: Date.now(),
    usageKey: 'onboarding-test-key',
  };
}

function seedWithHugeDraft() {
  return {
    version: 1,
    updatedAt: Date.now(),
    revision: 1,
    state: {
      phase: 'logo',
      brandingStep: 'logo_pick',
      chatLanguage: 'en',
      billingPlanId: 'grow',
      email: 'owner@test.co.za',
      firstName: 'Mobile',
      lastName: 'Owner',
      password: 'secret12',
      companyName: 'Mobile Shop',
      whatYouSell: 'widgets',
      brandColor: '#4F46E5',
      logoGenerationNotes: 'clean modern',
      products: [{ localId: 'p1', name: 'Photo product', price: '10', description: 'x', confirmed: true }],
      generatedLogoCandidates: [
        '/api/onboarding/brand-image/candidate?set=seed&i=0&v=thumb&sig=s0',
        '/api/onboarding/brand-image/candidate?set=seed&i=1&v=thumb&sig=s1',
        '/api/onboarding/brand-image/candidate?set=seed&i=2&v=thumb&sig=s2',
      ],
      layoutOptionsOffered: ['modern', 'classic', 'minimal', 'bold', 'grid', 'story'],
    },
    messages: [
      {
        id: 'a1',
        role: 'assistant',
        content: 'Pick a logo',
        createdAt: Date.now(),
      },
    ],
    screen: 'chat',
  };
}

async function installRoutes(page) {
  let polls = 0;
  let startBodyBytes = 0;

  const TINY_WEBP_BYTES = Buffer.from(
    'UklGRiQAAABXRUJQVlA4IBgAAAAwAQCdASoBAAEAAwA0JaQAA3AA/vuUAAA=',
    'base64'
  );

  await page.route('**/api/onboarding/brand-image/candidate**', async (route) => {
    await route.fulfill({ status: 200, contentType: 'image/webp', body: TINY_WEBP_BYTES });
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
    const raw = route.request().postData() || '';
    startBodyBytes = new TextEncoder().encode(raw).length;
    const parsed = JSON.parse(raw);
    if (parsed.state?.generatedLogoCandidates || parsed.state?.logoDataUrl) {
      throw new Error('generate-images POST must not include image fields');
    }
    const base = seedWithHugeDraft().state;
    await route.fulfill({
      status: 202,
      contentType: 'application/json',
      body: JSON.stringify({
        ok: true,
        status: 'running',
        state: {
          ...base,
          generatedLogoCandidates: undefined,
          generatedBannerCandidates: undefined,
          brandImageCursorJob: mockJob(),
          pendingImageGeneration: 'logo',
        },
      }),
    });
  });

  await page.route('**/api/onboarding/generate-images/status', async (route) => {
    polls += 1;
    const raw = route.request().postData() || '';
    const parsed = JSON.parse(raw);
    if (parsed.state?.generatedLogoCandidates) {
      throw new Error('status POST must not include generatedLogoCandidates');
    }
    if (!parsed.state?.brandImageCursorJob?.agentId) {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ ok: true, status: 'running' }),
      });
      return;
    }
    if (polls < 2) {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ ok: true, status: 'running' }),
      });
      return;
    }
    const previews = [
      '/api/onboarding/brand-image/candidate?set=mob&i=0&v=thumb&sig=aa',
      '/api/onboarding/brand-image/candidate?set=mob&i=1&v=thumb&sig=bb',
      '/api/onboarding/brand-image/candidate?set=mob&i=2&v=thumb&sig=cc',
    ];
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        ok: true,
        status: 'done',
        imageUrls: previews,
        candidateFullUrls: previews.map((u) => u.replace('v=thumb', 'v=full')),
        state: {
          ...seedWithHugeDraft().state,
          brandImageCursorJob: undefined,
          generatedLogoCandidates: previews,
        },
      }),
    });
  });

  return () => startBodyBytes;
}

async function runDevice(browser, device, label) {
  const context = await browser.newContext({ ...device, colorScheme: 'dark' });
  await skipFirstVisitWalkthrough(context);
    const page = await context.newPage();
  const getStartBytes = await installRoutes(page);

  await page.addInitScript(
    ({ key, payload }) => {
      localStorage.setItem(key, JSON.stringify(payload));
    },
    { key: STORAGE_KEY, payload: seedWithHugeDraft() }
  );

  await page.goto(`${BASE}/`, { waitUntil: 'networkidle' });
  await page.waitForSelector('[data-testid="onboarding-chat-card"]', { timeout: 60_000 });
  await page.waitForSelector('[data-testid="onboarding-brand-image-picker"]', {
    timeout: 60_000,
  });

  const startPost = page.waitForResponse(
    (res) =>
      res.request().method() === 'POST' &&
      res.url().includes('/api/onboarding/generate-images') &&
      !res.url().includes('/status'),
    { timeout: 45_000 }
  );
  await page.waitForSelector('button:has-text("Regenerate options")', { timeout: 30_000 });
  await page.click('button:has-text("Regenerate options")');
  await page.getByRole('button', { name: /Skip, surprise me/i }).click({ timeout: 30_000 });
  await startPost;
  await page.waitForResponse(
    async (res) => {
      if (
        !res.url().includes('/api/onboarding/generate-images/status') ||
        res.request().method() !== 'POST' ||
        res.status() !== 200
      ) {
        return false;
      }
      try {
        const body = await res.json();
        return body.status === 'done' && body.ok !== false;
      } catch {
        return false;
      }
    },
    { timeout: 90_000 }
  );
  await page.waitForSelector('[data-testid="onboarding-brand-image-picker"]', {
    timeout: 30_000,
  });

  const instantError = await page.locator('[data-testid="onboarding-brand-image-error"]').isVisible();
  if (instantError) {
    const details = await page.locator('[data-testid="onboarding-brand-image-error"]').innerText();
    throw new Error(`${label}: instant error after regenerate: ${details}`);
  }

  await page.setViewportSize({
    width: Math.max(320, device.viewport.width - 50),
    height: device.viewport.height + 60,
  });
  await page.evaluate(() => {
    Object.defineProperty(document, 'visibilityState', {
      configurable: true,
      get() {
        return this._vs || 'visible';
      },
    });
    document._vs = 'hidden';
    document.dispatchEvent(new Event('visibilitychange'));
    document._vs = 'visible';
    document.dispatchEvent(new Event('visibilitychange'));
  });

  await page.waitForTimeout(1500);
  const errorAfter = await page.locator('[data-testid="onboarding-brand-image-error"]').count();
  if (errorAfter > 0) {
    throw new Error(`${label}: error after poll completed`);
  }

  const bytes = getStartBytes();
  if (bytes <= 0 || bytes > 32_000) {
    throw new Error(`${label}: unexpected generate-images body size ${bytes}`);
  }
  console.log(`ok ${label} startBodyBytes=${bytes}`);
  await context.close();
}

async function main() {
  await withUnlaunchedSiteConfig(async () => {
    const browser = await chromium.launch();
    try {
      await runDevice(browser, devices['Pixel 5'], 'pixel-5-regenerate');
      await runDevice(browser, devices['iPhone 12'], 'iphone-12-regenerate');
      console.log('onboarding brand image mobile regenerate OK');
    } finally {
      await browser.close();
    }
  });
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});