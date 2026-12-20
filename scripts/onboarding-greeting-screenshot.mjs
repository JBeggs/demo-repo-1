import { chromium } from 'playwright';
import path from 'path';

const ARTIFACTS = '/opt/cursor/artifacts';
const BASE = process.env.SCREENSHOT_BASE || 'http://127.0.0.1:3000';

async function run() {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
  await page.goto(`${BASE}/`, { waitUntil: 'networkidle' });
  await page.waitForTimeout(800);
  await page.screenshot({
    path: path.join(ARTIFACTS, 'onboarding-turn1-language-greeting.png'),
    fullPage: true,
  });
  const input = page.locator('form input[type="text"], form input:not([type])').first();
  await input.fill('Hello, I want to build my company website.');
  await input.press('Enter');
  await page.waitForTimeout(2500);
  await page.screenshot({
    path: path.join(ARTIFACTS, 'onboarding-turn2-after-hello.png'),
    fullPage: true,
  });
  await browser.close();
}

run().catch((e) => {
  console.error(e);
  process.exit(1);
});