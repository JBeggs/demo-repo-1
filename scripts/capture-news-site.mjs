/**
 * News site screenshots (homepage, section, article, onboarding news step).
 * MOCK_API=true PLAYWRIGHT_BASE_URL=http://localhost:3000 node scripts/capture-news-site.mjs
 */
import { chromium } from 'playwright';
import { mkdirSync, readFileSync, writeFileSync } from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const OUT = '/opt/cursor/artifacts';
const BASE = process.env.PLAYWRIGHT_BASE_URL || 'http://localhost:3000';
mkdirSync(OUT, { recursive: true });

const newsSiteConfig = {
  version: 1,
  configured: true,
  companyId: '00000000-0000-4000-8000-000000000901',
  companySlug: 'riverside-demo',
  billingPlanId: 'news',
  name: 'Riverside Herald Demo',
  layout: 'modern',
  siteMode: 'news',
  brandColor: '#B91C1C',
  secondaryColor: '#1E3A8A',
  logoUrl: '',
  tagline: 'Trusted local journalism',
  description: 'Local news for the valley.',
  contact: { email: 'news@riverside.test', phone: '0825550000' },
  productRefs: [],
  featureConsent: { whatsapp_email_enquiries: true },
  news: {
    coverageAreas: 'Riverside Valley, Hillcrest & surrounds',
    sections: [
      { slug: 'local', name: 'Local', color: '#B91C1C' },
      { slug: 'sport', name: 'Sport', color: '#2563EB' },
      { slug: 'business', name: 'Business', color: '#059669' },
    ],
    editors: [
      { slug: 'jody-beggs', name: 'Jody Beggs' },
      { slug: 'news-desk', name: 'News Desk' },
    ],
    breakingHeadline: 'Council approves new community hall hours',
  },
  seo: { siteTitle: 'Riverside Herald Demo', metaDescription: 'Local news', noIndex: false },
};

const cfgPath = path.join(path.dirname(fileURLToPath(import.meta.url)), '../site-config.json');
const backup = readFileSync(cfgPath, 'utf8');

async function shot(page, name, viewport, url, fullPage = false) {
  await page.setViewportSize(viewport);
  await page.goto(BASE + url, { waitUntil: 'networkidle' });
  await page.waitForTimeout(600);
  const file = `${OUT}/${name}.png`;
  await page.screenshot({ path: file, fullPage });
  console.log('saved', path.basename(file));
}

const browser = await chromium.launch();
try {
  writeFileSync(cfgPath, `${JSON.stringify(newsSiteConfig, null, 2)}\n`);
  for (const mode of ['desktop', 'mobile-390']) {
    const viewport = mode === 'desktop' ? { width: 1280, height: 900 } : { width: 390, height: 844 };
    const page = await browser.newPage();
    await shot(page, `news-homepage-${mode}`, viewport, '/', true);
    if (mode === 'desktop') {
      await page.goto(BASE + '/', { waitUntil: 'networkidle' });
      const footer = page.locator('footer').first();
      await footer.scrollIntoViewIfNeeded();
      await page.waitForTimeout(300);
      await footer.screenshot({ path: `${OUT}/news-footer-desktop.png` });
      console.log('saved news-footer-desktop.png');
    }
    await shot(page, `news-section-local-${mode}`, viewport, '/category/local', true);
    await shot(page, `news-article-${mode}`, viewport, '/articles/community-hall-hours', false);
    await page.close();
  }

  writeFileSync(cfgPath, JSON.stringify({ ...JSON.parse(backup), configured: false }, null, 2));
  const progress = {
    version: 1,
    screen: 'chat',
    state: {
      phase: 'news_coverage',
      products: [],
      layoutOptionsOffered: ['modern', 'classic', 'minimal', 'bold', 'grid', 'story'],
      companyName: 'Valley Voice',
      siteMode: 'news',
      whatYouSell: 'News / magazine site',
      chatLanguage: 'en',
      email: 'editor@valley.test',
    },
    messages: [
      {
        id: '1',
        role: 'assistant',
        content: 'What areas or communities does Valley Voice cover?',
        createdAt: 1,
      },
    ],
  };
  const onboard = await browser.newPage({ viewport: { width: 1280, height: 900 } });
  await onboard.route('**/api/onboarding/progress', (route) =>
    route.fulfill({ status: 200, json: { configured: false } })
  );
  await onboard.goto(`${BASE}/?e2e=1`, { waitUntil: 'domcontentloaded' });
  await onboard.evaluate((p) => {
    localStorage.setItem('sitebuilder_onboarding_progress_v1', JSON.stringify(p));
    localStorage.removeItem('sitebuilder_onboarding_cleared');
  }, progress);
  await onboard.reload({ waitUntil: 'networkidle' });
  await onboard.waitForSelector('text=/areas or communities/i', { timeout: 15000 });
  await onboard.screenshot({ path: `${OUT}/news-onboarding-coverage-desktop.png`, fullPage: false });
  console.log('saved news-onboarding-coverage-desktop.png');
} finally {
  writeFileSync(cfgPath, backup);
  await browser.close();
}