/**
 * Storefront home screenshots for each header × footer combo (sampled).
 * PLAYWRIGHT_BASE_URL=http://localhost:3000 node scripts/capture-storefront-chrome-variants.mjs
 */
import { chromium } from 'playwright';
import { mkdirSync, readFileSync, writeFileSync } from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const OUT = '/opt/cursor/artifacts';
const BASE = process.env.PLAYWRIGHT_BASE_URL || 'http://localhost:3000';
const cfgPath = path.join(path.dirname(fileURLToPath(import.meta.url)), '../site-config.json');
mkdirSync(OUT, { recursive: true });

const backup = readFileSync(cfgPath, 'utf8');
const baseCfg = JSON.parse(backup);

const samples = [
  { header: 'balanced', footer: 'standard' },
  { header: 'centered', footer: 'minimal' },
  { header: 'compact', footer: 'standard' },
  { header: 'split', footer: 'columns' },
];

const browser = await chromium.launch();
try {
  for (const { header, footer } of samples) {
    const cfg = {
      ...baseCfg,
      configured: true,
      name: 'Chrome Demo Shop',
      brandColor: '#0F766E',
      secondaryColor: '#FBBF24',
      layout: 'modern',
      headerVariant: header,
      footerVariant: footer,
    };
    writeFileSync(cfgPath, `${JSON.stringify(cfg, null, 2)}\n`);
    const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
    await page.goto(`${BASE}/`, { waitUntil: 'networkidle' });
    await page.screenshot({
      path: `${OUT}/storefront-chrome-${header}-${footer}-desktop.png`,
      fullPage: false,
    });
    await page.close();
    console.log('saved', `storefront-chrome-${header}-${footer}-desktop.png`);
  }
} finally {
  writeFileSync(cfgPath, backup);
  await browser.close();
}