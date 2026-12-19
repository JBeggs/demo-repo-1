import { test, expect } from '@playwright/test';
import { copyFileSync, readFileSync, writeFileSync } from 'fs';
import path from 'path';
import { dismissStorefrontAnnouncement } from './helpers/storefront';

const fixture = path.join(__dirname, 'fixtures', 'site-config.json');
const rootConfig = path.join(__dirname, '..', 'site-config.json');

test.afterEach(() => {
  copyFileSync(fixture, rootConfig);
});

test('(L1) announcement bar dismiss hides the message', async ({ page }) => {
  const base = JSON.parse(readFileSync(fixture, 'utf8')) as Record<string, unknown>;
  writeFileSync(
    rootConfig,
    JSON.stringify(
      { ...base, storefront: { announcementText: 'E2E promo — free shipping today' } },
      null,
      2
    )
  );
  await page.goto('/');
  await expect(page.getByText('E2E promo')).toBeVisible();
  await dismissStorefrontAnnouncement(page);
  await expect(page.getByText('E2E promo')).toBeHidden();
});
