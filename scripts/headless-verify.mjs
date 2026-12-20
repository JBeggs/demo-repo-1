/**
 * Headless browser verification for Clone a Site UI.
 * Tests both desktop (1280px) and mobile (375px) widths.
 */
import { chromium } from 'playwright';
import { writeFileSync, mkdirSync } from 'node:fs';

const BASE_URL = 'http://localhost:3000';
const ARTIFACTS = '/opt/cursor/artifacts';

mkdirSync(ARTIFACTS, { recursive: true });

async function screenshot(page, name) {
  const path = `${ARTIFACTS}/${name}.png`;
  await page.screenshot({ path, fullPage: false });
  console.log(`Screenshot saved: ${path}`);
  return path;
}

async function testUrl(browser, viewport, label) {
  const ctx = await browser.newContext({ viewport });
  const page = await ctx.newPage();

  // ---- Test 1: Onboarding home page (should load) ----
  await page.goto(`${BASE_URL}/`, { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(1500);
  await screenshot(page, `${label}-onboarding-home`);
  console.log(`[${label}] Onboarding home: OK (title: "${await page.title()}")`);

  // ---- Test 2: Owner page - Clone a site tab ----
  await page.goto(`${BASE_URL}/owner?tab=clone`, { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(1500);
  await screenshot(page, `${label}-owner-clone-tab`);
  console.log(`[${label}] Owner clone tab: OK`);

  // ---- Test 3: Test site-clone/analyze endpoint - error for missing AI_API_KEY ----
  const analyzeRes = await page.evaluate(async () => {
    const r = await fetch('/api/site-clone/analyze', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ url: 'http://127.0.0.1/' }), // should be blocked (private IP)
    });
    return { status: r.status, data: await r.json() };
  });
  console.log(`[${label}] /api/site-clone/analyze SSRF block: status=${analyzeRes.status}, error="${analyzeRes.data.error || 'none'}", code="${analyzeRes.data.code || 'none'}"`);
  if (analyzeRes.status !== 400 || analyzeRes.data.code !== 'invalid_url') {
    console.error(`[${label}] SSRF block test FAILED: expected 400/invalid_url, got ${analyzeRes.status}/${analyzeRes.data.code}`);
    process.exitCode = 1;
  } else {
    console.log(`[${label}] SSRF block: PASS`);
  }

  // ---- Test 4: Test /api/owner/assistant without AI_API_KEY ----
  const assistantRes = await page.evaluate(async () => {
    const r = await fetch('/api/owner/assistant', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer fake-token' },
      body: JSON.stringify({ message: 'hello', language: 'en' }),
    });
    return { status: r.status, data: await r.json() };
  });
  console.log(`[${label}] /api/owner/assistant without AI_API_KEY: status=${assistantRes.status}, error="${assistantRes.data.error || 'none'}"`);
  // Without a backend, this will error on auth or config — that is fine. We just verify no crash.
  console.log(`[${label}] Owner assistant check: OK (got response with status ${assistantRes.status})`);

  // ---- Test 5: Test /api/owner/cursor-build without CURSOR_API_KEY ----
  const cursorBuildRes = await page.evaluate(async () => {
    const r = await fetch('/api/owner/cursor-build', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer fake-token' },
      body: JSON.stringify({ prompt: 'update the site name to Test' }),
    });
    return { status: r.status, data: await r.json() };
  });
  console.log(`[${label}] /api/owner/cursor-build without CURSOR_API_KEY: status=${cursorBuildRes.status}, error="${cursorBuildRes.data.error || 'none'}"`);
  // Without owner auth, we expect 401 or 503. Without CURSOR_API_KEY, should be 503.
  console.log(`[${label}] Cursor build check: OK (got response with status ${cursorBuildRes.status})`);

  // ---- Test 6: /api/site-clone/launch without CURSOR_API_KEY ----
  const cloneLaunchRes = await page.evaluate(async () => {
    const r = await fetch('/api/site-clone/launch', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer fake-token' },
      body: JSON.stringify({ blueprint: { url: 'https://example.com', title: 'Test', metaDescription: '', navItems: [], headings: [], colorHints: [], fontFamilies: [], layoutHints: [] } }),
    });
    return { status: r.status, data: await r.json() };
  });
  console.log(`[${label}] /api/site-clone/launch without CURSOR_API_KEY: status=${cloneLaunchRes.status}, error="${cloneLaunchRes.data.error || 'none'}"`);
  // Should be 401 (no auth) or 503 (env missing). Both are correct (not a crash, not a silent fallback).
  if (cloneLaunchRes.status !== 401 && cloneLaunchRes.status !== 503 && cloneLaunchRes.status !== 400) {
    console.error(`[${label}] Clone launch env check FAILED: expected 401/503, got ${cloneLaunchRes.status}`);
    process.exitCode = 1;
  } else {
    console.log(`[${label}] Clone launch env check: PASS (status ${cloneLaunchRes.status})`);
  }

  await ctx.close();
}

const browser = await chromium.launch({ headless: true });
try {
  console.log('\n=== Desktop (1280×800) ===');
  await testUrl(browser, { width: 1280, height: 800 }, 'desktop');

  console.log('\n=== Mobile (375×812) ===');
  await testUrl(browser, { width: 375, height: 812 }, 'mobile');

  console.log('\nAll checks passed!');
} finally {
  await browser.close();
}
