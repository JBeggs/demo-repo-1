/**
 * Desktop Chromium: per-session server draft + broken-state restore repair.
 * PLAYWRIGHT_BASE_URL=http://127.0.0.1:3000 node scripts/check-onboarding-desktop-restore.mjs
 */
import { chromium } from 'playwright';
import { withUnlaunchedSiteConfig } from './lib/with-unlaunched-site-config.mjs';
import { skipFirstVisitWalkthrough } from './lib/walkthrough-seen.mjs';

const BASE = process.env.PLAYWRIGHT_BASE_URL || 'http://127.0.0.1:3010';
const STORAGE_KEY = 'sitebuilder_onboarding_progress_v1';

const baseState = () => ({
  phase: 'company_name',
  chatLanguage: 'en',
  products: [],
  layoutOptionsOffered: ['modern', 'classic', 'minimal', 'bold', 'grid', 'story'],
});

async function putProgress(context, companyName) {
  const res = await context.request.put(`${BASE}/api/onboarding/progress`, {
    data: {
      state: {
        ...baseState(),
        companyName,
      },
      messages: [{ id: 'm1', role: 'assistant', content: `Draft for ${companyName}`, createdAt: 1 }],
      screen: 'chat',
    },
  });
  if (!res.ok()) throw new Error(`PUT failed ${res.status()} ${await res.text()}`);
}

async function getProgressCompany(context) {
  const res = await context.request.get(`${BASE}/api/onboarding/progress`);
  const data = await res.json();
  return data.draft?.state?.companyName;
}

async function main() {
  await withUnlaunchedSiteConfig(async () => {
  const browser = await chromium.launch();
  const a = await browser.newContext();
  const b = await browser.newContext();
  await skipFirstVisitWalkthrough(a);
  await skipFirstVisitWalkthrough(b);
  try {
    await putProgress(a, 'Desktop-Alpha');
    await putProgress(b, 'Desktop-Beta');
    const nameA = await getProgressCompany(a);
    const nameB = await getProgressCompany(b);
    if (nameA !== 'Desktop-Alpha' || nameB !== 'Desktop-Beta') {
      throw new Error(`session isolation failed: A=${nameA} B=${nameB}`);
    }
    console.log('ok per-session progress API');

    const broken = {
      version: 1,
      updatedAt: Date.now(),
      revision: 3,
      state: {
        phase: 'account_email',
        chatLanguage: 'en',
        billingPlanId: 'grow',
        brandingStep: 'logo_describe',
      },
      messages: [
        { id: '1', role: 'assistant', content: 'Describe your logo style.', createdAt: 1 },
        { id: '2', role: 'user', content: 'Skip, surprise me', createdAt: 2 },
      ],
      screen: 'chat',
    };
    const page = await a.newPage();
    await page.route('**/api/onboarding/progress**', async (route) => {
      if (route.request().method() === 'GET') {
        return route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({ configured: false }),
        });
      }
      return route.continue();
    });
    await page.addInitScript(
      ({ key, payload }) => localStorage.setItem(key, JSON.stringify(payload)),
      { key: STORAGE_KEY, payload: broken }
    );
    await page.goto(`${BASE}/?e2e=1`, { waitUntil: 'networkidle' });
    await page.waitForSelector('[data-testid="onboarding-chat-card"]');
    const placeholder = await page.locator('textarea, input[type="text"]').first().getAttribute('placeholder');
    if (!placeholder?.includes('@')) {
      throw new Error(`expected email placeholder, got ${placeholder}`);
    }
    const stale = await page.evaluate(() =>
      Array.from(document.querySelectorAll('button'))
        .map((b) => b.textContent)
        .some((t) => /surprise|regenerate logo/i.test(t || ''))
    );
    if (stale) {
      throw new Error('stale logo quick replies still visible on account_email step');
    }
    const regenBlocked = await page.evaluate(async () => {
      const buttons = Array.from(document.querySelectorAll('button'));
      return buttons.some((b) => /regenerate logo/i.test(b.textContent || ''));
    });
    if (regenBlocked) throw new Error('regenerate logo chip visible');
    console.log('ok desktop broken-state restore UX');
  } finally {
    await a.close();
    await b.close();
    await browser.close();
  }
  });
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});