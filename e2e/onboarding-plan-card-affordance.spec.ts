import { test, expect } from '@playwright/test';
import { copyFileSync } from 'fs';
import path from 'path';

const launched = path.join(__dirname, 'fixtures', 'site-config.json');
const unlaunched = path.join(__dirname, 'fixtures', 'site-config-unlaunched.json');
const rootConfig = path.join(__dirname, '..', 'site-config.json');

async function openPlanPicker(page: import('@playwright/test').Page) {
  copyFileSync(unlaunched, rootConfig);
  await page.addInitScript(() => {
    localStorage.setItem('sitebuilder-theme', 'dark');
    document.documentElement.classList.add('dark');
  });
  await page.goto('/', { waitUntil: 'networkidle' });
  await page.getByRole('button', { name: /^English$/i }).click();
  await expect(page.getByTestId('onboarding-selectable-plans')).toBeVisible({
    timeout: 60_000,
  });
}

async function assertPlanCardAffordance(
  page: import('@playwright/test').Page,
  planId: string
) {
  const card = page.getByTestId(`onboarding-plan-card-${planId}`);
  await expect(card).toBeVisible();
  await expect(card).toHaveCSS('cursor', 'pointer');
  await card.focus();
  const ring = await card.evaluate((el) => {
    const style = getComputedStyle(el);
    return {
      outlineWidth: style.outlineWidth,
      boxShadow: style.boxShadow,
    };
  });
  expect(ring.outlineWidth === '0px' ? ring.boxShadow : ring.outlineWidth).not.toBe('none');
  expect(ring.outlineWidth === '0px' ? ring.boxShadow.length : Number.parseFloat(ring.outlineWidth)).toBeTruthy();
}

test.describe('onboarding plan picker affordance', () => {
  test.afterEach(() => {
    copyFileSync(launched, rootConfig);
  });

  test('1280px dark: pointer cursor and focus ring on plan cards', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await openPlanPicker(page);
    await assertPlanCardAffordance(page, 'free');
    const monthly = page.getByTestId('plan-interval-monthly');
    await expect(monthly).toHaveCSS('cursor', 'pointer');
    await monthly.focus();
    const toggleRing = await monthly.evaluate((el) => getComputedStyle(el).boxShadow);
    expect(toggleRing).not.toBe('none');
  });

  test('375px dark: plan cards meet 44px min tap height', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 667 });
    await openPlanPicker(page);
    const card = page.getByTestId('onboarding-plan-card-free');
    const box = await card.boundingBox();
    expect(box).not.toBeNull();
    expect(box!.height).toBeGreaterThanOrEqual(44);
    const annual = page.getByTestId('plan-interval-annual');
    const annualBox = await annual.boundingBox();
    expect(annualBox!.height).toBeGreaterThanOrEqual(44);
  });
});