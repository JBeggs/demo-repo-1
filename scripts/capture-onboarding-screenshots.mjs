import { chromium } from 'playwright';
import { mkdirSync, readFileSync, writeFileSync } from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const cfgPath = path.join(path.dirname(fileURLToPath(import.meta.url)), '../site-config.json');

const OUT = '/opt/cursor/artifacts';
const BASE = process.env.PLAYWRIGHT_BASE_URL || 'http://localhost:3000';
mkdirSync(OUT, { recursive: true });

function chatHistory({ phase, extraAssistant }) {
  const base = [
    {
      id: 'm1',
      role: 'assistant',
      content:
        'Welcome! Choose a language to begin.\n\nWelkom! Kies \'n taal.\n\nSawubona! Khetha ulimi.',
      createdAt: 1,
    },
    { id: 'm2', role: 'user', content: 'English', createdAt: 2 },
    {
      id: 'm3',
      role: 'assistant',
      content: 'What is your company or publication name?',
      createdAt: 3,
    },
    { id: 'm4', role: 'user', content: 'Lantern Studio', createdAt: 4 },
    {
      id: 'm5',
      role: 'assistant',
      content: 'What type of site is this?',
      createdAt: 5,
    },
    { id: 'm6', role: 'user', content: 'Fashion & retail', createdAt: 6 },
    {
      id: 'm7',
      role: 'assistant',
      content: 'Who are your ideal customers?',
      createdAt: 7,
    },
    {
      id: 'm8',
      role: 'user',
      content: 'Design-conscious shoppers in Cape Town',
      createdAt: 8,
    },
  ];
  if (extraAssistant) {
    base.push({
      id: 'm9',
      role: 'assistant',
      content: extraAssistant,
      createdAt: 9,
    });
  }
  return base;
}

const sharedState = {
  chatLanguage: 'en',
  products: [],
  pricingIntroShown: true,
  email: 'studio@lantern.co.za',
  password: 'demo-password-12',
  companyName: 'Lantern Studio',
  whatYouSell: 'Handmade ceramics and homeware',
  targetCustomers: 'Design-conscious shoppers in Cape Town',
  toneOfVoice: 'Warm, premium, approachable',
  uniqueSellingPoints: 'Small-batch glazes made in Woodstock',
  serviceArea: 'Cape Town and nationwide shipping',
  openingHours: 'Tue–Sat 10:00–17:00',
  primaryCta: 'Shop the collection',
  social: { instagram: 'https://instagram.com/lanternstudio' },
  contextSkipped: {
    target_customers: true,
    tone: true,
    usp: true,
    service_area: true,
    hours: true,
    social: true,
    cta: true,
  },
  contactEmail: 'hello@lantern.co.za',
  contactPhoneSkipped: true,
  addressLine: '12 Albert Rd, Woodstock, Cape Town',
  brandColor: '#4F46E5',
  secondaryColor: '#A78BFA',
  layout: 'bold',
  headerVariant: 'split',
  footerVariant: 'columns',
  logoDataUrl: '',
  brandingStep: undefined,
  productsSkipped: true,
  pageContent: {
    about: {
      title: 'About',
      heading: 'About Lantern Studio',
      intro: 'We craft ceramics for everyday rituals.',
    },
    contact: {
      title: 'Contact',
      heading: 'Contact Lantern Studio',
      intro: 'Reach us for orders and studio visits.',
    },
    shop: {
      title: 'Shop',
      heading: 'Shop ceramics',
      intro: 'Browse mugs, bowls, and vases.',
    },
  },
};

async function seedContext(context, { state, messages, screen }) {
  await context.addInitScript(() => {
    localStorage.removeItem('company_id');
  });
  await context.route('**/api/onboarding/progress**', async (route) => {
    if (route.request().method() === 'GET') {
      await route.fulfill({ contentType: 'application/json', body: JSON.stringify({ configured: false }) });
      return;
    }
    await route.fulfill({ contentType: 'application/json', body: JSON.stringify({ ok: true }) });
  });
  const page = await context.newPage({ viewport: { width: 1280, height: 900 } });
  await page.goto(`${BASE}/?e2e=1`, { waitUntil: 'domcontentloaded' });
  await page.evaluate(
    ({ state, messages, screen }) => {
      localStorage.setItem(
        'sitebuilder_onboarding_progress_v1',
        JSON.stringify({ version: 1, state, messages, screen })
      );
    },
    { state, messages, screen }
  );
  await page.reload({ waitUntil: 'networkidle' });
  return page;
}

const siteCfg = JSON.parse(readFileSync(cfgPath, 'utf8'));
const savedConfigured = siteCfg.configured;
siteCfg.configured = false;
writeFileSync(cfgPath, `${JSON.stringify(siteCfg, null, 2)}\n`);

const browser = await chromium.launch();

const colorPage = await seedContext(await browser.newContext(), {
  state: { ...sharedState, phase: 'brand_colors' },
  messages: chatHistory({
    phase: 'brand_colors',
    extraAssistant: 'Pick brand colours using the palette picker below.',
  }),
  screen: 'chat',
});
await colorPage.waitForSelector('text=Brand colours', { timeout: 15000 }).catch(() =>
  colorPage.waitForSelector('text=BRAND COLOURS', { timeout: 5000 })
);
await colorPage.waitForSelector('text=Indigo dusk', { timeout: 5000 });
await colorPage.screenshot({ path: `${OUT}/onboarding-color-picker.png`, fullPage: true });

const layoutPage = await seedContext(await browser.newContext(), {
  state: { ...sharedState, phase: 'layout' },
  messages: chatHistory({
    phase: 'layout',
    extraAssistant: 'Choose a homepage layout using the picker below.',
  }),
  screen: 'chat',
});
await layoutPage.waitForSelector('text=Homepage layout', { timeout: 15000 });
await layoutPage.waitForSelector('text=Bold hero', { timeout: 5000 });
await layoutPage.screenshot({ path: `${OUT}/onboarding-layout-picker.png`, fullPage: true });

const pageContentPage = await seedContext(await browser.newContext(), {
  state: {
    ...sharedState,
    phase: 'page_content',
    pageContentCollect: 'contact',
    pageContent: { about: sharedState.pageContent.about },
  },
  messages: [
    ...chatHistory({ phase: 'page_content' }),
    {
      id: 'm10',
      role: 'assistant',
      content: 'Set the **Contact page** title, hero heading, and intro.',
      createdAt: 10,
    },
  ],
  screen: 'chat',
});
await pageContentPage.waitForSelector('text=Contact page', { timeout: 15000 });
await pageContentPage.screenshot({ path: `${OUT}/onboarding-page-content-step.png`, fullPage: true });

const reviewPage = await seedContext(await browser.newContext(), {
  state: { ...sharedState, phase: 'review' },
  messages: chatHistory({ phase: 'review', extraAssistant: "You're all set — review everything before launch." }),
  screen: 'review',
});
await reviewPage.waitForSelector('text=Business', { timeout: 15000 });
await reviewPage.waitForSelector('text=Live preview', { timeout: 5000 });
await reviewPage.screenshot({ path: `${OUT}/onboarding-review-panel.png`, fullPage: true });

const chatPage = await seedContext(await browser.newContext(), {
  state: { ...sharedState, phase: 'products', productCollectStep: 'intro' },
  messages: [
    ...chatHistory({ phase: 'products' }),
    {
      id: 'm10',
      role: 'assistant',
      content: 'Add your first product, or say you will add products later.',
      createdAt: 10,
    },
  ],
  screen: 'chat',
});
await chatPage.waitForSelector('text=0/10', { timeout: 15000 });
await chatPage.screenshot({ path: `${OUT}/onboarding-chat-refreshed.png`, fullPage: true });

const pricingPage = await seedContext(await browser.newContext(), {
  state: {
    ...sharedState,
    phase: 'account_email',
    chatLanguage: 'en',
    pricingIntroShown: true,
  },
  messages: [
    ...chatHistory({ phase: 'account_email' }),
    {
      id: 'm10',
      role: 'assistant',
      content: 'What email should we use for your owner account?',
      embedPricingPlans: true,
      pricingPlansSelectable: true,
      createdAt: 10,
    },
  ],
  screen: 'chat',
});
await pricingPage.waitForSelector('[data-testid="onboarding-selectable-plans"]', { timeout: 15000 });
await pricingPage.waitForSelector('text=Free plan', { timeout: 5000 });
await pricingPage.screenshot({ path: `${OUT}/onboarding-pricing-plans.png`, fullPage: true });

try {
  siteCfg.configured = true;
  writeFileSync(cfgPath, `${JSON.stringify(siteCfg, null, 2)}\n`);

  const ownerCtx = await browser.newContext();
  const ownerPage = await ownerCtx.newPage({ viewport: { width: 1280, height: 900 } });
  await ownerPage.goto(`${BASE}/owner?mockOwner=1`, { waitUntil: 'networkidle' });
  await ownerPage.getByRole('button', { name: 'Overview' }).click();
  await ownerPage.getByText('On your storefront', { exact: true }).waitFor({ timeout: 15000 });
  await ownerPage.getByText(/0\s*\/\s*10/).first().waitFor({ timeout: 10000 });
  await ownerPage.waitForTimeout(400);
  await ownerPage.screenshot({ path: `${OUT}/dashboard-ai-usage-ring.png`, fullPage: true });

  await ownerPage.getByRole('button', { name: 'AI editor' }).click();
  await ownerPage.locator('main h2:text-is("AI site editor")').waitFor({ timeout: 10000 });
  await ownerPage.getByText('Update copy, colours, products, and blog posts').waitFor({
    timeout: 5000,
  });
  await ownerPage.getByText(/Brand colour/).first().waitFor({ timeout: 10000 });
  await ownerPage.waitForTimeout(400);
  await ownerPage.screenshot({ path: `${OUT}/owner-ai-editor-usage-ring.png`, fullPage: true });
} finally {
  siteCfg.configured = savedConfigured;
  writeFileSync(cfgPath, `${JSON.stringify(siteCfg, null, 2)}\n`);
}

await browser.close();
console.log('Saved distinct onboarding screenshots to', OUT);