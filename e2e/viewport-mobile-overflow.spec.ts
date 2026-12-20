import { test, expect } from '@playwright/test';
import { copyFileSync, readFileSync, writeFileSync } from 'fs';
import path from 'path';
import { loginAsOwner } from './helpers/auth';

const fixtureConfig = path.join(__dirname, 'fixtures', 'site-config.json');
const unlaunchedConfig = path.join(__dirname, 'fixtures', 'site-config-unlaunched.json');
const rootConfig = path.join(__dirname, '..', 'site-config.json');

async function assertNoHorizontalOverflow(page: import('@playwright/test').Page) {
  const metrics = await page.evaluate(() => {
    const doc = document.documentElement;
    return {
      scrollWidth: doc.scrollWidth,
      clientWidth: doc.clientWidth,
    };
  });
  expect(metrics.scrollWidth).toBeLessThanOrEqual(metrics.clientWidth + 1);
}

test.describe('mobile horizontal overflow @320', () => {
  test.beforeEach(async () => {
    copyFileSync(fixtureConfig, rootConfig);
  });

  test.use({ viewport: { width: 320, height: 800 } });

  const routes: { name: string; path: string; setup?: (page: import('@playwright/test').Page) => Promise<void> }[] = [
    { name: 'home', path: '/' },
    { name: 'shop', path: '/shop' },
    { name: 'about', path: '/about' },
    { name: 'product', path: '/shop/sourdough-loaf' },
    { name: 'login', path: '/login' },
    { name: 'signup', path: '/signup' },
    {
      name: 'checkout',
      path: '/checkout',
      setup: async (page) => {
        await page.goto('/shop/sourdough-loaf');
        await page.getByRole('button', { name: /Add to cart/i }).first().click();
      },
    },
    {
      name: 'owner',
      path: '/owner',
      setup: async (page) => {
        await loginAsOwner(page, '/owner');
      },
    },
    {
      name: 'products',
      path: '/products',
      setup: async (page) => {
        await loginAsOwner(page, '/products');
      },
    },
    {
      name: 'settings',
      path: '/owner',
      setup: async (page) => {
        await loginAsOwner(page, '/owner?tab=settings');
      },
    },
  ];

  for (const route of routes) {
    test(route.name, async ({ page }) => {
      if (route.setup) await route.setup(page);
      if (route.name === 'settings') {
        await page.goto('/owner?tab=settings', { waitUntil: 'networkidle' });
      } else {
        await page.goto(route.path, { waitUntil: 'networkidle' });
      }
      await assertNoHorizontalOverflow(page);
    });
  }

  test('wizard onboarding', async ({ page }) => {
    const backup = readFileSync(rootConfig, 'utf8');
    try {
      copyFileSync(unlaunchedConfig, rootConfig);
      await page.goto('/?e2e=1', { waitUntil: 'networkidle' });
      await page.getByTestId('onboarding-chat-card').waitFor({ timeout: 60_000 });
      await assertNoHorizontalOverflow(page);
    } finally {
      writeFileSync(rootConfig, backup);
    }
  });
});