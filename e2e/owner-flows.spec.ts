import { test, expect } from '@playwright/test';
import { copyFileSync } from 'fs';
import path from 'path';
import {
  E2E_COMPANY_ID,
  E2E_OWNER_EMAIL,
  loginAsOwner,
  loginAsSuperuser,
  screenshotStep,
} from './helpers/auth';

const fixtureConfig = path.join(__dirname, 'fixtures', 'site-config.json');
const rootConfig = path.join(__dirname, '..', 'site-config.json');

function restoreLaunchedFixture() {
  copyFileSync(fixtureConfig, rootConfig);
}

test.describe.serial('owner mock E2E flows', () => {
  test.afterAll(async ({ request }) => {
    await request.post('/api/test/e2e/wipe-writable');
    await request.post('/api/test/e2e/mock-clear-site-reset-tasks');
  });

  test('(1) owner sign-in then dashboard loads', async ({ page }) => {
    restoreLaunchedFixture();
    await loginAsOwner(page, '/owner');
    await expect(page.getByRole('heading', { name: 'Sunrise Bakery' })).toBeVisible();
    await expect(page.getByText('Owner', { exact: true }).first()).toBeVisible();
    await screenshotStep(page, 'flow-1-owner-dashboard');
  });

  test('(4b) products list tab loads owner catalog from API route', async ({ page }) => {
    restoreLaunchedFixture();
    await loginAsOwner(page, '/products?tab=list');
    await expect(page.getByTestId('storefront-product-search')).toHaveCount(0);
    await expect(page.getByText(/Products \(\d+\)/)).toBeVisible({ timeout: 60_000 });
    await expect(page.getByText(/Products \(0\)/)).not.toBeVisible();
    await expect(page.getByText(/Sourdough/i)).toBeVisible();
    await screenshotStep(page, 'owner-products-list-tab');
  });

  test('(4) quick-add product with 5 images; edit shows 5/5', async ({ page }) => {
    test.setTimeout(180_000);
    restoreLaunchedFixture();
    await loginAsOwner(page, '/products?tab=quick');
    await expect(page.locator('input[name="name"]')).toBeVisible({ timeout: 60_000 });
    await page.locator('input[name="name"]').fill('E2E Five Gallery');
    await page.getByPlaceholder('0.00').fill('99');
    const categorySelect = page.locator('select').first();
    await categorySelect.waitFor();
    const optionLabels = await categorySelect.locator('option').allTextContents();
    if (!optionLabels.some((t) => /shop/i.test(t))) {
      await page.getByPlaceholder('New category name').fill('Shop');
      await page.getByRole('button', { name: 'Add', exact: true }).click();
    }
    await categorySelect.selectOption({ label: 'Shop' });

    const png = Buffer.from(
      'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
      'base64'
    );
    const files = Array.from({ length: 5 }, (_, i) => ({
      name: `img-${i}.png`,
      mimeType: 'image/png',
      buffer: png,
    }));
    await page
      .locator('input[type="file"][accept="image/jpeg,image/png,image/webp,image/svg+xml"]')
      .setInputFiles(files);
    await expect(page.getByText('5 / 5')).toBeVisible({ timeout: 60_000 });
    await page.getByRole('button', { name: 'Add product' }).click();
    await expect(page.getByText('E2E Five Gallery')).toBeVisible({ timeout: 30_000 });

    const row = page.locator('li').filter({ hasText: 'E2E Five Gallery' });
    await row.getByRole('button', { name: 'Edit' }).click();
    await expect(page.getByText('5 / 5')).toBeVisible({ timeout: 15_000 });
    await screenshotStep(page, 'flow-4-product-5-images');
  });

  test('(5) AI editor loads all tabs without error; save works', async ({ page }) => {
    restoreLaunchedFixture();
    await loginAsOwner(page, '/owner?tab=editor');
    await expect(page.getByRole('heading', { name: 'AI site editor' }).first()).toBeVisible({
      timeout: 30_000,
    });
    const tabs = ['Brand', 'Pages and heroes', 'Products', 'Blog', 'Payments and shipping', 'SEO', 'Extras'];
    for (const label of tabs) {
      await page.getByRole('button', { name: label, exact: true }).click();
      await expect(page.getByText(/failed|502|Session expired/i)).not.toBeVisible();
      await page.waitForTimeout(400);
    }
    await page.getByRole('button', { name: 'Brand', exact: true }).click();
    const saveResponse = page.waitForResponse(
      (r) => r.url().includes('/api/owner/editor') && r.request().method() === 'PATCH'
    );
    await page.getByRole('button', { name: 'Save brand' }).click();
    expect((await saveResponse).ok()).toBeTruthy();
    await screenshotStep(page, 'flow-5-ai-editor-save');
  });

  test('(6) SHOW_DEBUG_ERRORS shows real error in UI', async ({ page }) => {
    await page.goto('/e2e-forced-error');
    await expect(page.getByTestId('onboarding-debug-error-line')).toBeVisible();
    await expect(page.getByTestId('onboarding-debug-error-line')).toContainText('boom');
    await screenshotStep(page, 'flow-6-debug-error-boom');
  });

  test('(3a) superuser login has no JWT company; session uses deployed tenant', async ({ page }) => {
    restoreLaunchedFixture();
    await loginAsSuperuser(page, '/owner');
    const session = await page.evaluate(() => {
      const raw = localStorage.getItem('store_customer_session');
      return raw ? (JSON.parse(raw) as { companyId?: string }) : null;
    });
    expect(session?.companyId).toBe(E2E_COMPANY_ID);
  });

  test('(3) superuser start over DELETE progress succeeds', async ({ page }) => {
    restoreLaunchedFixture();
    await loginAsSuperuser(page, '/owner');
    await expect(page.getByRole('button', { name: /Start over \/ new site/i })).toBeVisible({
      timeout: 30_000,
    });
    page.once('dialog', (d) => d.accept());
    await page.getByRole('button', { name: /Start over \/ new site/i }).click();
    await expect(page.getByText('Authentication required')).not.toBeVisible({ timeout: 5_000 });
    await page.waitForURL((url) => url.pathname === '/', { timeout: 60_000 });
    await screenshotStep(page, 'flow-3-superuser-start-over');
  });

  test('(7) progress DELETE debugError is technical, not user-facing copy', async ({ request }) => {
    restoreLaunchedFixture();
    const res = await request.delete('/api/onboarding/progress');
    expect(res.status()).toBe(403);
    const data = (await res.json()) as {
      error?: string;
      debugError?: { message?: string };
      showDebugErrors?: boolean;
    };
    expect(data.showDebugErrors).toBe(true);
    expect(data.debugError?.message).toBeTruthy();
    expect(data.debugError?.message).not.toBe(data.error);
    expect(data.debugError?.message).toMatch(/superuser_or_owner_required/i);
  });

  test('(8) seo suggest exposes real AI failure in error and debugError', async ({ page, request }) => {
    restoreLaunchedFixture();
    await loginAsOwner(page, '/owner');
    const creds = await page.evaluate(() => {
      const tokens = localStorage.getItem('auth_tokens');
      const companyId = localStorage.getItem('company_id');
      const parsed = tokens ? (JSON.parse(tokens) as { access?: string }) : null;
      return { access: parsed?.access ?? '', companyId: companyId ?? '' };
    });
    expect(creds.access).toBeTruthy();
    const res = await request.post('/api/owner/seo/suggest', {
      headers: {
        Authorization: `Bearer ${creds.access}`,
        'X-Company-Id': creds.companyId,
        'Content-Type': 'application/json',
      },
      data: { pageId: 'home' },
    });
    expect(res.status()).toBeGreaterThanOrEqual(500);
    const data = (await res.json()) as {
      error?: string;
      debugError?: { message?: string };
      showDebugErrors?: boolean;
    };
    expect(data.showDebugErrors).toBe(true);
    expect(data.error).toMatch(/AI provider returned|fetch failed|AI suggest failed/i);
    expect(data.debugError?.message).toBeTruthy();
    expect(data.debugError?.message).not.toBe('AI suggest failed');
    expect(data.debugError?.message).toMatch(/AI provider returned|fetch failed|ECONNREFUSED|connect/i);
    await screenshotStep(page, 'flow-8-seo-suggest-ai-error');
  });

  test('(2) site reset approve, complete, draft clear, land on onboarding', async ({ page, request }) => {
    restoreLaunchedFixture();
    await loginAsOwner(page, '/owner');
    page.once('dialog', (d) => d.accept());
    await page.locator('details').filter({ hasText: 'Advanced' }).locator('summary').click();
    await page.getByRole('button', { name: /Reset my site|reset my site/i }).click();
    await expect(page.getByText(/Reset requested|confirm payment/i)).toBeVisible({ timeout: 30_000 });

    const approve = await request.post('/api/test/e2e/mock-approve-site-reset', {
      data: { companyId: E2E_COMPANY_ID },
    });
    expect(approve.ok()).toBeTruthy();

    await page.goto('/owner');
    await expect(page.getByRole('heading', { name: /Resetting your site/i })).toBeVisible({
      timeout: 30_000,
    });
    await page.waitForURL('**/', { timeout: 120_000 });
    await expect(page.getByText(/Which language would you like/i)).toBeVisible({
      timeout: 60_000,
    });
    await screenshotStep(page, 'flow-2-reset-onboarding');
  });

  async function prepareOwnerResetFlow(request: import('@playwright/test').APIRequestContext) {
    restoreLaunchedFixture();
    await request.post('/api/test/e2e/wipe-writable');
    await request.post('/api/test/e2e/mock-clear-site-reset-tasks');
  }

  function advancedResetPanel(page: import('@playwright/test').Page) {
    return page.locator('details').filter({ hasText: 'Advanced' });
  }

  async function openAdvancedReset(page: import('@playwright/test').Page) {
    await advancedResetPanel(page).locator('summary').click();
    await expect(advancedResetPanel(page).getByText(/Reset my site|reset my site/i).first()).toBeVisible();
  }

  async function requestOwnerSiteReset(page: import('@playwright/test').Page) {
    page.once('dialog', (d) => d.accept());
    await advancedResetPanel(page).getByRole('button', { name: /Reset my site/i }).click();
    await expect(page.getByText(/Reset requested|confirm payment/i)).toBeVisible({ timeout: 30_000 });
  }

  test('(9a) stuck site reset error stays inline on dashboard (desktop)', async ({ page, request }) => {
    await prepareOwnerResetFlow(request);
    await loginAsOwner(page, '/owner');
    await openAdvancedReset(page);
    await requestOwnerSiteReset(page);

    const approve = await request.post('/api/test/e2e/mock-approve-site-reset', {
      data: { companyId: E2E_COMPANY_ID },
    });
    expect(approve.ok()).toBeTruthy();
    const stuck = await request.post('/api/test/e2e/mock-site-reset-stuck-published', {
      data: { companyId: E2E_COMPANY_ID },
    });
    expect(stuck.ok()).toBeTruthy();

    await page.reload();
    await expect(page.getByRole('heading', { name: /Resetting your site/i })).not.toBeVisible({
      timeout: 10_000,
    });
    await openAdvancedReset(page);
    const alert = advancedResetPanel(page).getByRole('alert').filter({ hasText: /still published/i });
    await expect(alert).toBeVisible({ timeout: 30_000 });
    await expect(page.getByTestId('site-reset-debug-error-line')).toContainText(/alreadyApplied=true/);
    await page.getByRole('link', { name: 'Edit site' }).click();
    await page.getByRole('button', { name: 'Brand', exact: true }).click();
    await expect(page.getByRole('button', { name: 'Save brand' })).toBeVisible();
    await page.getByRole('link', { name: 'Settings' }).click();
    await expect(page.getByRole('button', { name: /Save settings/i })).toBeVisible();
    await screenshotStep(page, 'flow-9a-stuck-reset-inline-desktop');
  });

  test('(9b) stuck site reset error stays inline at 375px', async ({ page, request }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await prepareOwnerResetFlow(request);
    await loginAsOwner(page, '/owner');
    await openAdvancedReset(page);
    await requestOwnerSiteReset(page);

    const approve = await request.post('/api/test/e2e/mock-approve-site-reset', {
      data: { companyId: E2E_COMPANY_ID },
    });
    expect(approve.ok()).toBeTruthy();
    const stuck = await request.post('/api/test/e2e/mock-site-reset-stuck-published', {
      data: { companyId: E2E_COMPANY_ID },
    });
    expect(stuck.ok()).toBeTruthy();

    await page.reload();
    await expect(page.getByRole('heading', { name: /Resetting your site/i })).not.toBeVisible({
      timeout: 10_000,
    });
    await openAdvancedReset(page);
    await expect(
      advancedResetPanel(page).getByRole('alert').filter({ hasText: /still published/i })
    ).toBeVisible({ timeout: 30_000 });
    await page.getByRole('link', { name: 'Products' }).click();
    await expect(page.getByRole('heading', { name: /Products/i })).toBeVisible({ timeout: 15_000 });
    await screenshotStep(page, 'flow-9b-stuck-reset-inline-mobile');
  });

  test('(9c) reset overlay error can be dismissed', async ({ page, request }) => {
    await prepareOwnerResetFlow(request);
    await loginAsOwner(page, '/owner');
    await openAdvancedReset(page);
    await requestOwnerSiteReset(page);
    const approve = await request.post('/api/test/e2e/mock-approve-site-reset', {
      data: { companyId: E2E_COMPANY_ID },
    });
    expect(approve.ok()).toBeTruthy();
    const approveBody = (await approve.json()) as { taskId?: string };

    let releaseResetRun = () => undefined as void;
    const resetRunHeld = new Promise<void>((resolve) => {
      releaseResetRun = resolve;
    });
    await page.route('**/api/onboarding/reset-run', async (route) => {
      await resetRunHeld;
      await route.continue();
    });

    await page.goto('/owner');
    await expect(page.getByRole('heading', { name: /Resetting your site/i })).toBeVisible({
      timeout: 30_000,
    });
    const failed = await request.post('/api/test/e2e/mock-site-reset-failed-progress', {
      data: { companyId: E2E_COMPANY_ID, taskId: approveBody.taskId },
    });
    expect(failed.ok()).toBeTruthy();

    await expect(page.getByRole('button', { name: /Close and return to dashboard/i })).toBeVisible({
      timeout: 30_000,
    });
    releaseResetRun();
    await page.getByRole('button', { name: /Close and return to dashboard/i }).click();
    await expect(page.getByRole('heading', { name: /Resetting your site/i })).not.toBeVisible();
    await openAdvancedReset(page);
    await expect(
      advancedResetPanel(page).getByRole('alert').filter({ hasText: /still published/i })
    ).toBeVisible();
    await screenshotStep(page, 'flow-9c-reset-overlay-dismiss');
  });
});