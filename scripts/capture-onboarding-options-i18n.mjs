import { chromium } from 'playwright';
import { mkdirSync, readFileSync, writeFileSync } from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const cfgPath = path.join(path.dirname(fileURLToPath(import.meta.url)), '../site-config.json');
const OUT = '/opt/cursor/artifacts';
const BASE = process.env.PLAYWRIGHT_BASE_URL || 'http://localhost:3000';
mkdirSync(OUT, { recursive: true });

async function seedBusinessTypePage(context, { lang, expectText, outfile }) {
  const state = {
    phase: 'what_you_sell',
    chatLanguage: lang,
    products: [],
    companyName: lang === 'af' ? 'Lantern Atelier' : 'Ivenkile yeLantern',
    email: 'demo@example.co.za',
    password: 'demo-password-12',
  };
  const messages = [
    {
      id: 'm1',
      role: 'assistant',
      content: lang === 'af' ? 'Watter tipe werf is dit?' : 'Luhlobo luni lwesayithi?',
      createdAt: 1,
    },
  ];
  await context.addInitScript(() => {
    localStorage.removeItem('company_id');
  });
  await context.route('**/api/onboarding/progress**', async (route) => {
    if (route.request().method() === 'GET') {
      await route.fulfill({
        contentType: 'application/json',
        body: JSON.stringify({ configured: false }),
      });
      return;
    }
    await route.fulfill({ contentType: 'application/json', body: JSON.stringify({ ok: true }) });
  });
  const page = await context.newPage({ viewport: { width: 1280, height: 900 } });
  await page.goto(`${BASE}/?e2e=1`, { waitUntil: 'domcontentloaded' });
  await page.evaluate(
    ({ state, messages }) => {
      localStorage.setItem(
        'sitebuilder_onboarding_progress_v1',
        JSON.stringify({ version: 1, state, messages, screen: 'chat' })
      );
    },
    { state, messages }
  );
  await page.reload({ waitUntil: 'networkidle' });
  await page.waitForSelector(`text=${expectText}`, { timeout: 20000 });
  await page.screenshot({ path: path.join(OUT, outfile), fullPage: true });
  await page.close();
}

const siteCfg = JSON.parse(readFileSync(cfgPath, 'utf8'));
const savedConfigured = siteCfg.configured;
siteCfg.configured = false;
writeFileSync(cfgPath, `${JSON.stringify(siteCfg, null, 2)}\n`);

const browser = await chromium.launch();

await seedBusinessTypePage(await browser.newContext(), {
  lang: 'af',
  expectText: 'Nuus / tydskrifwerf',
  outfile: 'onboarding-business-type-afrikaans.png',
});

await seedBusinessTypePage(await browser.newContext(), {
  lang: 'xh',
  expectText: 'Ibheyikhi nokutya',
  outfile: 'onboarding-business-type-isixhosa.png',
});

await browser.close();

siteCfg.configured = savedConfigured;
writeFileSync(cfgPath, `${JSON.stringify(siteCfg, null, 2)}\n`);

console.log('Saved screenshots to', OUT);