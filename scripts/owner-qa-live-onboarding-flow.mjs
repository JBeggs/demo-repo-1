/**
 * Live QA: fresh owner via onboarding (Free plan), optional launch, products list check.
 * Usage:
 *   MOCK_API=false NEXT_PUBLIC_API_URL=https://3pillars.pythonanywhere.com/api \
 *   PLAYWRIGHT_BASE_URL=http://127.0.0.1:3020 \
 *   node scripts/owner-qa-live-onboarding-flow.mjs
 *
 * Writes screenshots to /opt/cursor/artifacts/qa-live-*.png and prints OWNER_* env for verify script.
 */
import { chromium } from 'playwright';
import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from 'fs';
import path from 'path';

const BASE = process.env.PLAYWRIGHT_BASE_URL || 'http://127.0.0.1:3020';
const ART = '/opt/cursor/artifacts';
const ROOT_CONFIG = path.join(process.cwd(), 'site-config.json');
const UNLAUNCHED = path.join(process.cwd(), 'e2e/fixtures/site-config-unlaunched.json');
const ts = Date.now();
const EMAIL = process.env.QA_OWNER_EMAIL || `qa.${ts}@example.com`;
const PASSWORD = process.env.QA_OWNER_PASSWORD || 'QaOwnerPass1!';

let configBackup;
try {
  configBackup = readFileSync(ROOT_CONFIG, 'utf8');
} catch {
  configBackup = null;
}

async function shot(page, name) {
  mkdirSync(ART, { recursive: true });
  const file = path.join(ART, `qa-live-${name}.png`);
  await page.screenshot({ path: file, fullPage: true });
  console.log(`screenshot: ${file}`);
}

async function clickQuickReply(page, pattern) {
  const btn = page.getByRole('button', { name: pattern });
  await btn.first().click({ timeout: 60_000 });
}

async function typeInChat(page, text) {
  const input = page.locator('[data-testid="onboarding-chat-composer"] textarea, [data-testid="onboarding-chat-composer"] input').first();
  await input.waitFor({ timeout: 60_000 });
  await input.fill(text);
  await page.locator('[data-testid="onboarding-chat-send"]').click();
}

async function main() {
  copyFileSync(UNLAUNCHED, ROOT_CONFIG);
  const browser = await chromium.launch();
  const page = await browser.newPage();
  const report = { email: EMAIL, password: PASSWORD, steps: [] };

  try {
    await page.goto(`${BASE}/?e2e=1`, { waitUntil: 'networkidle', timeout: 120_000 });
    await shot(page, '01-onboarding-start');

    await page.waitForSelector('[data-testid="onboarding-chat-card"]', { timeout: 120_000 });
    report.steps.push('onboarding_visible');

    // Language
    if (await page.getByRole('button', { name: /^English$/i }).isVisible().catch(() => false)) {
      await clickQuickReply(page, /^English$/i);
    }

    // Plan: Free
    if (await page.getByRole('button', { name: /Free/i }).first().isVisible().catch(() => false)) {
      await page.getByRole('button', { name: /Free/i }).first().click({ timeout: 60_000 });
    }
    await shot(page, '02-after-plan');

  // Account details via chat turns
    const fields = [
      { hint: /email/i, value: EMAIL },
      { hint: /first name/i, value: 'QA' },
      { hint: /last name/i, value: 'Owner' },
      { hint: /password/i, value: PASSWORD },
      { hint: /business|company|shop name/i, value: `QA Shop ${ts}` },
      { hint: /what do you sell|what you sell/i, value: 'Artisan bread and pastries' },
    ];

    for (const { hint, value } of fields) {
      const composer = page.locator('[data-testid="onboarding-chat-composer"]');
      if (await composer.isVisible().catch(() => false)) {
        await typeInChat(page, value);
        await page.waitForTimeout(1500);
      }
    }
    await shot(page, '03-after-account');

    // Colour / layout shortcuts when offered
    for (const label of [/Next/i, /Continue/i, /Looks good/i, /Modern/i, /Skip/i]) {
      const b = page.getByRole('button', { name: label }).first();
      if (await b.isVisible().catch(() => false)) {
        await b.click({ timeout: 15_000 }).catch(() => {});
        await page.waitForTimeout(800);
      }
    }
    await shot(page, '04-branding-progress');

    // Products: add one with image if on products step
    const productName = page.locator('input[name="name"]');
    if (await productName.isVisible().catch(() => false)) {
      await productName.fill('QA Live Loaf');
      await page.getByPlaceholder('0.00').fill('45');
      const png = Buffer.from(
        'iVBORw0KGgoAAAANSUhEUgAAAAoAAAAKCAYAAACNMs+9AAAAFUlEQVR42mP8z8BQz0AEYBxVSF+FABJADveWkH6oAAAAAElFTkSuQmCC',
        'base64'
      );
      const fileInput = page.locator('input[type="file"][accept*="image"]').first();
      if (await fileInput.count()) {
        await fileInput.setInputFiles({ name: 'loaf.png', mimeType: 'image/png', buffer: png });
      }
      await page.getByRole('button', { name: /Add product|Confirm/i }).first().click({ timeout: 30_000 }).catch(() => {});
      await shot(page, '05-product-added');
    }

    // Launch attempt
    const launchBtn = page.getByRole('button', { name: /Launch|Publish|Go live/i }).first();
    if (await launchBtn.isVisible().catch(() => false)) {
      await launchBtn.click({ timeout: 30_000 });
      await page.waitForTimeout(5000);
      await shot(page, '06-after-launch-click');
    } else {
      await typeInChat(page, 'launch');
      await page.waitForTimeout(3000);
      await shot(page, '06-launch-chat');
    }

    const errVisible = await page.locator('[data-testid="onboarding-brand-image-error"], [data-testid="onboarding-debug-error-line"]').first().isVisible().catch(() => false);
    if (errVisible) {
      const errText = await page.locator('[data-testid="onboarding-brand-image-error"], [data-testid="onboarding-debug-error-line"]').first().innerText();
      report.brandError = errText;
    }

    // If logged in / launched, open products list
    await page.goto(`${BASE}/products?tab=list`, { waitUntil: 'networkidle', timeout: 120_000 }).catch(() => {});
    await shot(page, '07-products-list');
    const productsTitle = await page.locator('text=/Products \\(\\d+\\)/').first().textContent().catch(() => '');
    report.productsHeading = productsTitle?.trim();

    const companyId = await page.evaluate(() => localStorage.getItem('company_id'));
    report.companyId = companyId || '';

    console.log('\n--- QA owner credentials (local only) ---');
    console.log(`OWNER_EMAIL=${EMAIL}`);
    console.log(`OWNER_PASSWORD=${PASSWORD}`);
    if (companyId) console.log(`OWNER_COMPANY_ID=${companyId}`);
    console.log(JSON.stringify(report, null, 2));
  } finally {
    await browser.close();
    if (configBackup) writeFileSync(ROOT_CONFIG, configBackup);
    else copyFileSync(UNLAUNCHED, ROOT_CONFIG);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});