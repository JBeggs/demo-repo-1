import { test, expect } from '@playwright/test';
import { copyFileSync } from 'fs';
import path from 'path';
import { loginAsOwner, screenshotStep } from './helpers/auth';

const fixtureConfig = path.join(__dirname, 'fixtures', 'site-config.json');
const rootConfig = path.join(__dirname, '..', 'site-config.json');

function restoreLaunchedFixture() {
  copyFileSync(fixtureConfig, rootConfig);
}

test.describe.serial('storefront mock E2E flows', () => {
  test('(S1) home and product page load', async ({ page }) => {
    restoreLaunchedFixture();
    await page.goto('/');
    await expect(page.locator('h1').first()).toContainText(/Fresh every morning/i);
    await page.goto('/shop/sourdough-loaf');
    await expect(page.locator('h1').first()).toContainText(/Sourdough Loaf/i);
    await screenshotStep(page, 'storefront-home-product');
  });

  test('(S2) cart add and contact form', async ({ page, request }) => {
    restoreLaunchedFixture();
    await page.goto('/shop/sourdough-loaf');
    await page.getByRole('button', { name: /Add to cart/i }).click();
    await page.goto('/checkout');
    await expect(page.getByText(/Sourdough Loaf/i)).toBeVisible({ timeout: 30_000 });
    const contact = await request.post('/api/store/contact', {
      data: {
        payload: { name: 'E2E', email: 'e2e@test.com', message: 'Hello' },
      },
    });
    expect(contact.status()).toBe(201);
    await screenshotStep(page, 'storefront-cart-contact');
  });

  test('(S3) shopper register login logout', async ({ page, request }) => {
    restoreLaunchedFixture();
    const email = `shopper-${Date.now()}@e2e.test`;
    const reg = await request.post('/api/store/customer/register', {
      data: {
        email,
        password: 'ShopperPass1!',
        firstName: 'E2E',
        lastName: 'Shopper',
        phone: '+27000000000',
      },
    });
    expect(reg.status()).toBe(201);
    await page.goto('/login');
    await expect(page.getByRole('heading', { name: /Sign in to shop/i })).toBeVisible();
    await page.locator('input[type="email"]').fill(email);
    await page.locator('input[type="password"]').fill('ShopperPass1!');
    await page.getByRole('button', { name: /^Sign in$/i }).click();
    await page.waitForURL('**/account**', { timeout: 30_000 });
    await screenshotStep(page, 'storefront-shopper-login');
  });

  test('(S4) owner sign out', async ({ page }) => {
    restoreLaunchedFixture();
    await loginAsOwner(page, '/owner');
    await page.getByRole('button', { name: 'Sign out' }).first().click();
    await expect(page).not.toHaveURL(/\/owner/);
    await screenshotStep(page, 'owner-sign-out');
  });

  test('(6c) home shows category shelf copy and product cap link', async ({ page }) => {
    restoreLaunchedFixture();
    await page.goto('/');
    await expect(page.getByRole('heading', { name: 'Shop', level: 2 })).toBeVisible({
      timeout: 30_000,
    });
    await expect(page.getByRole('link', { name: /Sourdough Loaf/i })).toBeVisible();
    await screenshotStep(page, 'storefront-home-category-shelf');
  });

  test('(6j) checkout defaults to collection when shipping is zero', async ({ page, request }) => {
    restoreLaunchedFixture();
    const companyId = '00000000-0000-4000-8000-000000000101';
    const productId = '00000000-0000-4000-8000-000000000301';
    const session = await request.post('/api/store/cart/session');
    expect(session.status()).toBe(201);
    const { guest_cart_token: guestToken } = (await session.json()) as { guest_cart_token: string };
    await page.addInitScript(
      ({ token, id }) => {
        localStorage.setItem(`store_guest_cart_token_${id}`, token);
      },
      { token: guestToken, id: companyId }
    );
    const add = await request.post('/api/store/cart/items', {
      headers: { 'x-guest-cart-token': guestToken },
      data: { product_id: productId, quantity: 1 },
    });
    expect(add.status()).toBe(200);
    await page.goto('/checkout');
    await expect(page.getByText(/Sourdough Loaf/i)).toBeVisible({ timeout: 30_000 });
    await expect(page.getByRole('heading', { name: 'Delivery' })).toBeVisible({ timeout: 30_000 });
    const collectRadio = page.locator('label:has-text("Collection (free)") input[type="radio"]');
    await expect(collectRadio).toBeChecked({ timeout: 30_000 });
    await screenshotStep(page, 'storefront-checkout-collect-default');
  });

  test('(S5a) product search is full-width on 320px storefront', async ({ page }) => {
    restoreLaunchedFixture();
    await page.setViewportSize({ width: 320, height: 800 });
    await page.goto('/');
    const searchRow = page.getByTestId('storefront-header-search-row');
    await expect(searchRow).toBeVisible({ timeout: 30_000 });
    const input = page.getByTestId('storefront-product-search-input');
    await expect(input).toBeVisible();
    await expect(input).toHaveAttribute('id', 'storefront-header-search');
    const labelled = page.locator('label[for="storefront-header-search"]');
    await expect(labelled).toHaveCount(1);
    const rowBox = await searchRow.boundingBox();
    const inputBox = await input.boundingBox();
    expect(rowBox).toBeTruthy();
    expect(inputBox).toBeTruthy();
    if (rowBox && inputBox) {
      expect(inputBox.width).toBeGreaterThan(rowBox.width * 0.85);
      expect(inputBox.height).toBeGreaterThanOrEqual(44);
    }
    await screenshotStep(page, 'storefront-search-320');
  });

  test('(S5b) product search comfortable width on desktop', async ({ page }) => {
    restoreLaunchedFixture();
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.goto('/');
    const search = page.getByTestId('storefront-product-search');
    await expect(search).toBeVisible({ timeout: 30_000 });
    const box = await search.boundingBox();
    expect(box).toBeTruthy();
    if (box) {
      expect(box.width).toBeGreaterThanOrEqual(360);
      expect(box.width).toBeLessThanOrEqual(720);
    }
    await screenshotStep(page, 'storefront-search-desktop');
  });

  test('(S6) about desktop gallery thumbnails are visible at 1280px', async ({ page }) => {
    restoreLaunchedFixture();
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.goto('/about');
    await expect(page.locator('h1').first()).toContainText(/About Sunrise Bakery/i);
    await page.getByTestId('storefront-cookie-dismiss').click().catch(() => undefined);
    const row = page.getByTestId('about-desktop-gallery');
    await expect(row).toBeVisible({ timeout: 30_000 });
    const thumbs = row.getByTestId('about-gallery-thumb');
    const count = await thumbs.count();
    expect(count).toBeGreaterThanOrEqual(1);
    for (let i = 0; i < count; i++) {
      const thumb = thumbs.nth(i);
      await expect(thumb).toBeVisible();
      const box = await thumb.boundingBox();
      expect(box).toBeTruthy();
      if (box) {
        expect(box.width).toBeGreaterThanOrEqual(96);
        expect(box.height).toBeGreaterThanOrEqual(96);
      }
    }
    const feature = page.getByTestId('about-feature-image');
    await expect(feature).toBeVisible();
    const featureBox = await feature.boundingBox();
    expect(featureBox).toBeTruthy();
    if (featureBox) {
      expect(featureBox.width).toBeGreaterThan(120);
      expect(featureBox.height).toBeGreaterThan(90);
    }
    await screenshotStep(page, 'storefront-about-desktop-gallery');
  });

  test('(S5c) manager bar does not overlap search when owner browses shop', async ({ page }) => {
    restoreLaunchedFixture();
    await loginAsOwner(page, '/shop');
    await page.setViewportSize({ width: 390, height: 844 });
    const search = page.getByTestId('storefront-product-search');
    const managerNav = page.getByTestId('storefront-owner-admin-bar');
    await expect(search).toBeVisible({ timeout: 30_000 });
    await expect(managerNav).toBeVisible();
    const searchBox = await search.boundingBox();
    const managerBox = await managerNav.boundingBox();
    expect(searchBox).toBeTruthy();
    expect(managerBox).toBeTruthy();
    if (searchBox && managerBox) {
      expect(managerBox.y + managerBox.height).toBeLessThanOrEqual(searchBox.y + 2);
    }
    await screenshotStep(page, 'storefront-search-owner-no-overlap');
  });
});