/**
 * Capture Clone a Site UI screenshots.
 */
import { chromium } from 'playwright';
import { mkdirSync } from 'node:fs';

const BASE_URL = 'http://localhost:3000';
const ARTIFACTS = '/opt/cursor/artifacts';

mkdirSync(ARTIFACTS, { recursive: true });

const browser = await chromium.launch({ headless: true });

for (const [label, viewport] of [
  ['desktop', { width: 1280, height: 800 }],
  ['mobile', { width: 375, height: 812 }],
]) {
  const ctx = await browser.newContext({ viewport });
  const page = await ctx.newPage();

  // ---- Clone a site tab (mockOwner=1 bypasses auth redirect) ----
  await page.goto(`${BASE_URL}/owner?mockOwner=1&tab=clone`, { waitUntil: 'networkidle' });
  // Wait for the actual clone tab content to load (past auth redirect / hydration)
  try {
    await page.waitForSelector('[data-testid="onboarding-entry-pending"]', { timeout: 500 }).catch(() => {});
    // The actual dashboard loads asynchronously — wait for Globe icon in clone tab
    await page.waitForSelector('h2:has-text("Clone a site"), h1:has-text("Clone a site")', { timeout: 8000 });
  } catch {
    // fall through — capture whatever is there
  }
  await page.waitForTimeout(1000);
  const cloneDesk = `${ARTIFACTS}/${label}-clone-site-ui.png`;
  await page.screenshot({ path: cloneDesk, fullPage: true });
  console.log(`[${label}] Clone site UI: ${cloneDesk} (title: "${await page.title()}")`);

  // ---- Owner editor tab (AI site editor) ----
  await page.goto(`${BASE_URL}/owner?mockOwner=1&tab=editor`, { waitUntil: 'networkidle' });
  await page.waitForTimeout(2000);
  const editorDesk = `${ARTIFACTS}/${label}-owner-editor-tab.png`;
  await page.screenshot({ path: editorDesk, fullPage: true });
  console.log(`[${label}] Owner editor: ${editorDesk}`);

  // ---- Storefront homepage ----
  await page.goto(`${BASE_URL}/`, { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(1500);
  const homeDesk = `${ARTIFACTS}/${label}-storefront-home.png`;
  await page.screenshot({ path: homeDesk, fullPage: false });
  console.log(`[${label}] Storefront home: ${homeDesk}`);

  await ctx.close();
}

await browser.close();
console.log('Done');
