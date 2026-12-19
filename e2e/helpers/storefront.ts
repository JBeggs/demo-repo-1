import type { Page } from '@playwright/test';

export async function dismissStorefrontAnnouncement(page: Page) {
  const btn = page.getByTestId('storefront-announcement-dismiss');
  if (await btn.isVisible().catch(() => false)) {
    await btn.click();
  }
}
