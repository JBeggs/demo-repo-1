import type { Page } from '@playwright/test';

export const E2E_OWNER_EMAIL = 'owner@sunrise.test';
export const E2E_OWNER_PASSWORD = 'OwnerPass1!';
export const E2E_SUPERUSER_EMAIL = 'superuser@sunrise.test';
export const E2E_SUPERUSER_PASSWORD = 'SuperPass1!';
export const E2E_COMPANY_ID = '00000000-0000-4000-8000-000000000101';

export async function loginAsOwner(page: Page, next = '/owner') {
  await page.goto(`/login?next=${encodeURIComponent(next)}`);
  await page.locator('input[type="email"]').fill(E2E_OWNER_EMAIL);
  await page.locator('input[type="password"]').fill(E2E_OWNER_PASSWORD);
  await page.getByRole('button', { name: /^Sign in$/i }).click();
  await page.waitForURL(`**${next}**`, { timeout: 60_000 });
}

export async function loginAsSuperuser(page: Page, next = '/owner') {
  await page.goto(`/login?next=${encodeURIComponent(next)}`);
  await page.locator('input[type="email"]').fill(E2E_SUPERUSER_EMAIL);
  await page.locator('input[type="password"]').fill(E2E_SUPERUSER_PASSWORD);
  await page.getByRole('button', { name: /^Sign in$/i }).click();
  await page.waitForURL(`**${next}**`, { timeout: 60_000 });
}

export async function screenshotStep(page: Page, name: string) {
  const safe = name.replace(/[^a-z0-9_-]+/gi, '-').toLowerCase();
  await page.screenshot({
    path: `${process.env.E2E_ARTIFACTS_DIR || 'e2e-artifacts'}/e2e-screenshots/${safe}.png`,
    fullPage: true,
  });
}