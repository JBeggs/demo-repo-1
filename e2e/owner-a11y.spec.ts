import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { copyFileSync } from 'fs';
import path from 'path';
import { loginAsOwner } from './helpers/auth';

const launched = path.join(__dirname, 'fixtures', 'site-config.json');
const rootConfig = path.join(__dirname, '..', 'site-config.json');

async function expectNoSeriousAxeViolations(page: import('@playwright/test').Page) {
  const results = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21aa'])
    .analyze();
  const serious = results.violations.filter(
    (v) => v.impact === 'serious' || v.impact === 'critical'
  );
  expect(serious, JSON.stringify(serious, null, 2)).toEqual([]);
}

test.describe('owner workspace a11y', () => {
  test.beforeEach(() => {
    copyFileSync(launched, rootConfig);
  });

  test('(A1) overview has one h1 and passes axe', async ({ page }) => {
    await loginAsOwner(page, '/owner?mockOwner=1');
    await expect(page.getByRole('heading', { level: 1 })).toHaveCount(1);
    await expectNoSeriousAxeViolations(page);
  });

  test('(A2) settings tab passes axe', async ({ page }) => {
    await loginAsOwner(page, '/owner?tab=settings&mockOwner=1');
    await expect(page.getByRole('heading', { level: 1 })).toHaveCount(1);
    await expect(page.getByRole('button', { name: /Save settings/i })).toBeVisible();
    await expectNoSeriousAxeViolations(page);
  });

  test('(A3) editor tab passes axe', async ({ page }) => {
    await loginAsOwner(page, '/owner?tab=editor&mockOwner=1');
    await expect(page.getByRole('heading', { level: 1 })).toHaveCount(1);
    await expect(page.getByRole('heading', { name: /AI site editor/i }).first()).toBeVisible();
    await expectNoSeriousAxeViolations(page);
  });
});