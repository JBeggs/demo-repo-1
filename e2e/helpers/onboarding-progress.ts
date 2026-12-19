import type { Page } from '@playwright/test';

/** Open onboarding home after server/local progress hydration (session cookie stable). */
export async function gotoOnboardingHome(page: Page) {
  await page.goto('/');
  await page.getByTestId('onboarding-progress-hydrated').waitFor({
    state: 'attached',
    timeout: 60_000,
  });
}