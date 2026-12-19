import { readFileSync } from 'fs';
import path from 'path';
import type { Page } from '@playwright/test';

const helperDir = __dirname;

function loadRealBackendCompanyFixture(): { companyId: string; companySlug: string } {
  const raw = readFileSync(
    path.join(helperDir, '../fixtures/site-config-real-backend-company.json'),
    'utf8'
  );
  const json = JSON.parse(raw) as { companyId: string; companySlug: string };
  return { companyId: json.companyId, companySlug: json.companySlug };
}

/** Launched tenant for real-backend owner E2E (ids/slug from site-config fixture). */
export const REAL_BACKEND_COMPANY_FIXTURE = loadRealBackendCompanyFixture();
export const REAL_BACKEND_COMPANY_ID = REAL_BACKEND_COMPANY_FIXTURE.companyId;
export const REAL_BACKEND_COMPANY_SLUG = REAL_BACKEND_COMPANY_FIXTURE.companySlug;

export function realBackendSuperuserConfigured(): boolean {
  return Boolean(
    process.env.E2E_SUPERUSER_EMAIL?.trim() && process.env.E2E_SUPERUSER_PASSWORD
  );
}

function superuserCredentialsFromEnv(): { email: string; password: string } {
  const email = process.env.E2E_SUPERUSER_EMAIL?.trim();
  const password = process.env.E2E_SUPERUSER_PASSWORD;
  if (!email || !password) {
    throw new Error('E2E_SUPERUSER_EMAIL and E2E_SUPERUSER_PASSWORD are required');
  }
  return { email, password };
}

/** Align browser storage with fixture tenant (customer session wins over legacy company_id). */
async function applyRealBackendCompanyFixture(
  page: Page,
  fixture: { companyId: string; companySlug: string }
) {
  await page.evaluate(({ companyId, companySlug }) => {
    localStorage.setItem('company_id', companyId);
    const sessionKey = 'store_customer_session';
    const raw = localStorage.getItem(sessionKey);
    if (raw) {
      const session = JSON.parse(raw) as Record<string, unknown>;
      localStorage.setItem(
        sessionKey,
        JSON.stringify({ ...session, companyId, companySlug })
      );
    }
  }, fixture);
}

/** Sign in via the real 3pillars-backed login flow (never hard-coded test passwords). */
export async function loginRealSuperuser(page: Page, next = '/owner') {
  const { email, password } = superuserCredentialsFromEnv();
  await page.goto(`/login?next=${encodeURIComponent(next)}`);
  await page.locator('input[type="email"]').fill(email);
  await page.locator('input[type="password"]').fill(password);
  await page.getByRole('button', { name: /^Sign in$/i }).click();
  await page.waitForURL(`**${next}**`, { timeout: 120_000 });
  await applyRealBackendCompanyFixture(page, REAL_BACKEND_COMPANY_FIXTURE);
}

export async function ownerApiContext(page: Page): Promise<{
  access: string;
  companyId: string;
}> {
  return page.evaluate(() => {
    const sessionRaw = localStorage.getItem('store_customer_session');
    const session = sessionRaw ? (JSON.parse(sessionRaw) as { companyId?: string }) : null;
    const tokensRaw =
      localStorage.getItem('store_customer_tokens') || localStorage.getItem('auth_tokens');
    const parsed = tokensRaw ? (JSON.parse(tokensRaw) as { access?: string }) : null;
    const companyId = session?.companyId ?? localStorage.getItem('company_id') ?? '';
    return { access: parsed?.access ?? '', companyId };
  });
}

export function assertNotGenericApiMessage(message: string | undefined, forbidden: string[]) {
  const text = (message || '').trim();
  if (!text) throw new Error('Expected a non-empty API message');
  for (const bad of forbidden) {
    if (text === bad) {
      throw new Error(`API returned generic message: ${bad}`);
    }
  }
}