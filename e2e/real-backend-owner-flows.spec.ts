import { test, expect } from '@playwright/test';
import {
  assertNotGenericApiMessage,
  loginRealSuperuser,
  ownerApiContext,
  REAL_BACKEND_COMPANY_ID,
  realBackendSuperuserConfigured,
} from './helpers/real-backend-auth';

/** Evidence line for the test report: status + truncated body, never request headers or tokens. */
function logResult(id: string, status: number, body: unknown) {
  const text = JSON.stringify(body) ?? '';
  const safe = /access|refresh|token|password/i.test(text)
    ? '[body withheld: may contain credentials]'
    : text.slice(0, 400);
  console.log(`REAL_BACKEND_RESULT ${id} status=${status} body=${safe}`);
}

const GENERIC_FAILURE_STRINGS = ['AI suggest failed', 'Something went wrong', 'Request failed'];
const OWNER_ONLY = 'Only the shop owner can request a reset.';
const allowAiSpend = process.env.E2E_ALLOW_AI_SPEND === '1';

test.describe('real backend superuser owner flows', () => {
  test.skip(
    !realBackendSuperuserConfigured(),
    'Requires E2E_SUPERUSER_EMAIL and E2E_SUPERUSER_PASSWORD'
  );

  test('(O1) superuser signs in and reaches owner dashboard', async ({ page }) => {
    await loginRealSuperuser(page, '/owner');
    const ctx = await ownerApiContext(page);
    expect(ctx.access.length).toBeGreaterThan(10);
    expect(ctx.companyId).toBe(REAL_BACKEND_COMPANY_ID);
    await expect(page.getByText(/E2E Production Tenant|Owner/i).first()).toBeVisible({
      timeout: 60_000,
    });
  });

  test('(O2) start over / new site clears onboarding (DELETE progress)', async ({ page }) => {
    await loginRealSuperuser(page, '/owner');
    await expect(page.getByRole('button', { name: /Start over \/ new site/i })).toBeVisible({
      timeout: 60_000,
    });
    page.once('dialog', (d) => d.accept());
    const delPromise = page.waitForResponse(
      (r) =>
        r.url().includes('/api/onboarding/progress') && r.request().method() === 'DELETE'
    );
    await page.getByRole('button', { name: /Start over \/ new site/i }).click();
    const del = await delPromise;
    expect(del.status()).toBe(200);
    const body = (await del.json()) as { ok?: boolean; debugError?: { message?: string } };
    logResult('O2', del.status(), body);
    expect(body.ok).toBe(true);
    if (body.debugError?.message) {
      expect(body.debugError.message).not.toBe('Could not clear onboarding draft.');
    }
  });

  test('(O3) site reset status is read-only (200 or owner-only 403)', async ({
    page,
    request,
  }) => {
    await loginRealSuperuser(page, '/owner');
    const ctx = await ownerApiContext(page);
    const headers = {
      Authorization: `Bearer ${ctx.access}`,
      'X-Company-Id': ctx.companyId,
      'Content-Type': 'application/json',
    };

    const statusRes = await request.get('/api/onboarding/reset-status', { headers });
    const statusBody = await statusRes.json();
    logResult('O3 reset-status', statusRes.status(), statusBody);

    if (statusRes.status() === 403) {
      expect(statusBody.error).toBe(OWNER_ONLY);
      expect(statusBody.showDebugErrors).toBe(true);
      expect(statusBody.debugError?.message).toMatch(/403|Forbidden|owner|Backend returned/i);
    } else {
      expect(statusRes.status()).toBe(200);
    }
  });

  test('(O3b) dashboard shows owner-only reset message with real debugError', async ({
    page,
    request,
  }) => {
    await loginRealSuperuser(page, '/owner');
    const ctx = await ownerApiContext(page);
    const probe = await request.get('/api/onboarding/reset-status', {
      headers: {
        Authorization: `Bearer ${ctx.access}`,
        'X-Company-Id': ctx.companyId,
      },
    });
    test.skip(probe.status() !== 403, 'Dashboard reset error UI applies when reset-status is 403');

    const alert = page.getByRole('alert').filter({ hasText: OWNER_ONLY });
    await expect(alert).toBeVisible({ timeout: 60_000 });
    await expect(alert).toContainText(/Backend returned 403 for \/v1\/admin\/tasks\/owner\//);
  });

  test('(O4) settings save does not trigger deploy', async ({ page }) => {
    await loginRealSuperuser(page, '/owner?tab=settings');
    await expect(page.getByRole('button', { name: /Save settings/i })).toBeVisible({
      timeout: 60_000,
    });
    const publishPosts: string[] = [];
    page.on('request', (r) => {
      if (r.url().includes('/api/publish') && r.method() === 'POST') {
        publishPosts.push(r.url());
      }
    });
    const desc = page.getByLabel(/Meta description/i);
    if (await desc.isVisible()) {
      await desc.fill(`E2E meta ${Date.now()}`);
    }
    const saveRes = page.waitForResponse(
      (r) => r.url().includes('/api/owner/settings') && r.request().method() === 'PATCH'
    );
    await page.getByRole('button', { name: /Save settings/i }).click();
    const res = await saveRes;
    expect(res.ok()).toBeTruthy();
    const data = (await res.json()) as { ok?: boolean; error?: string };
    logResult('O4 settings PATCH', res.status(), data);
    expect(data.ok).toBe(true);
    expect(publishPosts).toHaveLength(0);
  });

  test('(O5) editor save succeeds', async ({ page }) => {
    await loginRealSuperuser(page, '/owner?tab=editor');
    await expect(page.getByRole('heading', { name: /AI site editor/i }).first()).toBeVisible({
      timeout: 60_000,
    });
    await page.getByRole('button', { name: 'Brand', exact: true }).click();
    const saveResponse = page.waitForResponse(
      (r) => r.url().includes('/api/owner/editor') && r.request().method() === 'PATCH'
    );
    await page.getByRole('button', { name: 'Save brand' }).click();
    const res = await saveResponse;
    expect(res.ok()).toBeTruthy();
    const data = (await res.json()) as { ok?: boolean; error?: string };
    logResult('O5 editor PATCH', res.status(), data);
    if (data.error) assertNotGenericApiMessage(data.error, GENERIC_FAILURE_STRINGS);
    expect(data.ok).toBe(true);
  });

  test('(O6) SEO suggest rejects unauthenticated requests with real error', async ({
    request,
  }) => {
    const res = await request.post('/api/owner/seo/suggest', {
      headers: { 'Content-Type': 'application/json' },
      data: { pageId: 'home' },
    });
    const data = (await res.json()) as {
      error?: string;
      showDebugErrors?: boolean;
      debugError?: { message?: string };
    };
    logResult('O6 seo/suggest unauthenticated', res.status(), data);
    expect(res.status()).toBe(401);
    assertNotGenericApiMessage(data.error, GENERIC_FAILURE_STRINGS);
    if (data.showDebugErrors) {
      expect(data.debugError?.message).toBeTruthy();
    }
  });

  test('(O6b) SEO suggest spends allowance only when E2E_ALLOW_AI_SPEND=1', async ({
    page,
    request,
  }) => {
    test.skip(!allowAiSpend, 'Set E2E_ALLOW_AI_SPEND=1 to run metered SEO suggest against the real backend');
    await loginRealSuperuser(page, '/owner');
    const ctx = await ownerApiContext(page);
    const res = await request.post('/api/owner/seo/suggest', {
      headers: {
        Authorization: `Bearer ${ctx.access}`,
        'X-Company-Id': ctx.companyId,
        'Content-Type': 'application/json',
      },
      data: { pageId: 'home' },
    });
    const data = (await res.json()) as {
      error?: string;
      suggestions?: unknown[];
      showDebugErrors?: boolean;
      debugError?: { message?: string };
      code?: string;
    };
    logResult('O6b seo/suggest', res.status(), data);
    if (res.status() === 402) {
      expect(data.code).toBe('AI_ALLOWANCE_EXCEEDED');
      expect(data.error).toMatch(/allowance/i);
      return;
    }
    if (res.ok()) {
      expect(Array.isArray(data.suggestions) || data.suggestions === undefined).toBeTruthy();
    } else {
      assertNotGenericApiMessage(data.error, GENERIC_FAILURE_STRINGS);
    }
  });

  test('(O7) authenticated API errors expose debugError when enabled', async ({ request, page }) => {
    await loginRealSuperuser(page, '/owner');
    const ctx = await ownerApiContext(page);
    const res = await request.post('/api/owner/seo/suggest', {
      headers: {
        Authorization: `Bearer ${ctx.access}`,
        'X-Company-Id': ctx.companyId,
        'Content-Type': 'application/json',
      },
      data: { productId: '00000000-0000-0000-0000-000000000000' },
    });
    const data = (await res.json()) as {
      showDebugErrors?: boolean;
      debugError?: { message?: string };
      error?: string;
    };
    logResult('O7 seo/suggest missing product', res.status(), data);
    expect(res.status()).toBe(404);
    expect(data.showDebugErrors).toBe(true);
    expect(data.error).toMatch(/product/i);
    expect(data.debugError?.message).toBeTruthy();
  });
});