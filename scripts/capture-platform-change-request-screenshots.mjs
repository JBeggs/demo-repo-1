import { chromium } from 'playwright';
import { mkdirSync } from 'fs';

const OUT = '/opt/cursor/artifacts';
const BASE = process.env.PLAYWRIGHT_BASE_URL || 'http://localhost:3000';
mkdirSync(OUT, { recursive: true });

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });

await page.goto(`${BASE}/platform/change-requests`, { waitUntil: 'networkidle' });
await page.waitForSelector('text=Page not found', { timeout: 15000 });
await page.screenshot({
  path: `${OUT}/platform-change-request-visitor-not-found.png`,
  fullPage: true,
});

await browser.close();