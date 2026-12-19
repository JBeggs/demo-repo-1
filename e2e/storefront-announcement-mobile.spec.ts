import { test, expect } from '@playwright/test';
import { copyFileSync, readFileSync, writeFileSync } from 'fs';
import path from 'path';

const fixture = path.join(__dirname, 'fixtures', 'site-config.json');
const rootConfig = path.join(__dirname, '..', 'site-config.json');

test.afterEach(() => {
  copyFileSync(fixture, rootConfig);
});

for (const width of [375, 390]) {
  test(`(M-bar) announcement/utility bar never covers page controls @${width}`, async ({ page }) => {
    const base = JSON.parse(readFileSync(fixture, 'utf8')) as Record<string, unknown>;
    writeFileSync(
      rootConfig,
      JSON.stringify({ ...base, storefront: { announcementText: 'E2E promo — free shipping today' } }, null, 2)
    );
    await page.setViewportSize({ width, height: 812 });
    for (const route of ['/', '/shop', '/shop/sourdough-loaf', '/contact']) {
      await page.goto(route);
      const bar = page.getByTestId('storefront-announcement-bar');
      await expect(bar).toBeVisible();
      const layout = await page.evaluate(() => {
        const barEl = document.querySelector('[data-testid="storefront-announcement-bar"]') as HTMLElement;
        let pinned = false;
        for (let e: HTMLElement | null = barEl; e; e = e.parentElement) {
          const pos = getComputedStyle(e).position;
          if (pos === 'fixed' || pos === 'sticky') pinned = true;
        }
        const header = document.querySelector('[data-testid="storefront-header"]') as HTMLElement | null;
        return {
          barPinned: pinned,
          barInHeader: !!barEl.closest('header'),
          headerPos: header ? getComputedStyle(header).position : null,
        };
      });
      expect(layout.barInHeader, `${route}: bar inside header`).toBe(false);
      expect(layout.barPinned, `${route}: bar fixed/sticky`).toBe(false);
      expect(['fixed', 'sticky']).not.toContain(layout.headerPos);

      // Scroll every visible control to just below the top edge: nothing may sit on top of it.
      const covered = await page.evaluate(() => {
        const out: string[] = [];
        const els = [...document.querySelectorAll('main a, main button, main input, main textarea, main select')]
          .filter((e) => (e as HTMLElement).getBoundingClientRect().height > 0)
          .slice(0, 25) as HTMLElement[];
        for (const el of els) {
          const r0 = el.getBoundingClientRect();
          window.scrollBy(0, r0.top - 8);
          const r = el.getBoundingClientRect();
          const hit = document.elementFromPoint(r.left + r.width / 2, Math.max(1, r.top + Math.min(r.height / 2, 10)));
          if (hit && !el.contains(hit) && !hit.contains(el)) {
            if (hit.closest('header,[data-testid="storefront-announcement-bar"]')) {
              out.push((el.innerText || el.getAttribute('aria-label') || el.tagName).trim().slice(0, 30));
            }
          }
        }
        window.scrollTo(0, 0);
        return out;
      });
      expect(covered, `${route}: controls covered by bar/header`).toEqual([]);

      for (const loc of [page.getByTestId('storefront-announcement-dismiss'), bar.locator('a')]) {
        const n = await loc.count();
        for (let i = 0; i < n; i++) {
          const box = await loc.nth(i).boundingBox();
          if (!box) continue;
          expect(box.width, `${route}: bar control width`).toBeGreaterThanOrEqual(24);
          expect(box.height, `${route}: bar control height`).toBeGreaterThanOrEqual(24);
        }
      }
    }
    await page.screenshot({ path: test.info().outputPath(`announcement-bar-${width}.png`) });
  });
}

const COVER_PROBE = `(() => {
  const banner = document.querySelector('[data-testid="storefront-cookie-banner"]');
  const out = [];
  const els = [...document.querySelectorAll('a, button, input, textarea, select')].filter((e) => {
    if (banner && banner.contains(e)) return false;
    const r = e.getBoundingClientRect();
    return r.width > 0 && r.height > 0 && getComputedStyle(e).visibility !== 'hidden';
  });
  for (const el of els) {
    const r = el.getBoundingClientRect();
    if (r.bottom <= 0 || r.top >= window.innerHeight) continue;
    const x = Math.min(Math.max(r.left + r.width / 2, 1), window.innerWidth - 1);
    const y = Math.min(Math.max(r.top + Math.min(r.height / 2, 8), 1), window.innerHeight - 1);
    const hit = document.elementFromPoint(x, y);
    if (hit && banner && banner.contains(hit)) {
      out.push((el.innerText || el.getAttribute('aria-label') || el.tagName).trim().slice(0, 30));
    }
  }
  return out;
})()`;

for (const vp of [
  { width: 844, height: 390 },
  { width: 667, height: 375 },
  { width: 390, height: 844 },
  { width: 375, height: 667 },
]) {
  test(`(M-cookie) cookie notice never covers content or controls @${vp.width}x${vp.height}`, async ({ page }) => {
    await page.setViewportSize(vp);
    for (const route of ['/', '/shop', '/shop/sourdough-loaf', '/contact']) {
      await page.goto(route);
      const banner = page.getByTestId('storefront-cookie-banner').filter({ visible: true });
      await expect(banner, `${route}: banner shown`).toHaveCount(1);
      const position = await banner.evaluate((el) => getComputedStyle(el).position);
      expect(position, `${route}: banner must be in the page flow on phones`).not.toBe('fixed');
      const total = await page.evaluate(() => document.documentElement.scrollHeight);
      const covered = new Set<string>();
      for (let y = 0; y <= total; y += Math.max(60, Math.floor(vp.height / 3))) {
        await page.evaluate((top) => window.scrollTo(0, top), y);
        for (const name of (await page.evaluate(COVER_PROBE)) as string[]) covered.add(name);
      }
      expect([...covered], `${route}: controls under the cookie notice`).toEqual([]);
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth
      );
      expect(overflow, `${route}: horizontal overflow`).toBeLessThanOrEqual(0);
      await page.evaluate(() => window.scrollTo(0, 0));
    }
    await page.screenshot({ path: test.info().outputPath(`cookie-${vp.width}x${vp.height}.png`) });
    await page.getByTestId('storefront-cookie-dismiss').filter({ visible: true }).click();
    await expect(page.getByTestId('storefront-cookie-banner').filter({ visible: true })).toHaveCount(0);
  });
}

test('(M-cookie) on a wide, tall screen the fixed notice reserves page space so the footer stays reachable', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/');
  const banner = page.getByTestId('storefront-cookie-banner').filter({ visible: true });
  await expect(banner).toHaveCount(1);
  expect(await banner.evaluate((el) => getComputedStyle(el).position)).toBe('fixed');
  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
  expect((await page.evaluate(COVER_PROBE)) as string[]).toEqual([]);
});
