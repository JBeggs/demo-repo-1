import { test, expect, type Page } from '@playwright/test';
import { copyFileSync } from 'fs';
import path from 'path';
import { loginAsOwner } from './helpers/auth';

/**
 * Owner AI editor: each section has its own AI section (wording, buttons, prompt, what it fills).
 * The AI provider is the e2e mock route, which answers by the owner's last message and can report which
 * section's prompt it was sent.
 */
const fixtureConfig = path.join(__dirname, 'fixtures', 'site-config.json');
const rootConfig = path.join(__dirname, '..', 'site-config.json');

async function openEditor(page: Page, tab: string) {
  expect((await page.request.post('/api/test/e2e/mock-ai-usage-reset')).ok()).toBeTruthy();
  copyFileSync(fixtureConfig, rootConfig);
  await loginAsOwner(page, '/owner?tab=editor');
  await expect(page.getByRole('heading', { name: 'AI site editor' }).first()).toBeVisible({ timeout: 30_000 });
  await page.getByRole('button', { name: tab, exact: true }).click();
}

async function send(page: Page, placeholder: string | RegExp, text: string) {
  await page.getByPlaceholder(placeholder).fill(text);
  await page.getByRole('button', { name: 'Send AI message' }).click();
}

async function expectNoHorizontalOverflow(page: Page) {
  const m = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    clientWidth: document.documentElement.clientWidth,
  }));
  expect(m.scrollWidth).toBeLessThanOrEqual(m.clientWidth + 1);
}

for (const vp of [
  { name: 'desktop', width: 1280, height: 900 },
  { name: 'phone-390', width: 390, height: 800 },
  { name: 'phone-320', width: 320, height: 700 },
]) {
  test.describe(`owner AI sections (${vp.name})`, () => {
    test.use({ viewport: { width: vp.width, height: vp.height } });

    test('Blog: own wording and buttons, starter text, readable draft preview, Draft/Publish choice, blog prompt only', async ({
      page,
    }) => {
      await openEditor(page, 'Blog');
      await expect(page.getByText('AI for blog posts:')).toBeVisible();
      await expect(page.getByText('Tell me what the post is about')).toBeVisible();
      for (const label of ['Write a post', 'Title ideas', 'Write an excerpt', 'Suggest tags', 'Cover image idea']) {
        await expect(page.getByRole('button', { name: label, exact: true })).toBeVisible();
      }
      // No products wording in the Blog AI section.
      await expect(page.getByText('Add sample product')).toHaveCount(0);
      await expect(page.getByRole('link', { name: 'Open the Newsroom' })).toHaveAttribute('href', '/news');

      // A starter button fills the box and does not send anything.
      const box = page.getByPlaceholder(/Describe the post you want/);
      await page.getByRole('button', { name: 'Write a post', exact: true }).click();
      await expect(box).toHaveValue('Write a blog post about ');
      await expect(page.getByText('Preview —')).toHaveCount(0);

      // Which prompt did the model get?
      await send(page, /Describe the post you want/, 'Prompt check');
      await expect(page.getByTestId('owner-assistant-log')).toContainText('blogSection=true productRules=false');

      await send(page, /Describe the post you want/, 'Give me title ideas for spring');
      const log = page.getByTestId('owner-assistant-log');
      await expect(log).toContainText('What the bees did this winter');
      // Replies end with the Blog section's own hint, not the shared one.
      await expect(log).toContainText('Pick a button above to start a post');
      await expect(log).not.toContainText('Use a quick action above');

      await send(page, /Describe the post you want/, 'Write a blog post about spring honey');
      await expect(page.getByText('Preview — Add blog post: Spring honey is here')).toBeVisible({ timeout: 30_000 });
      const preview = page.getByTestId('owner-blog-preview-0');
      await expect(preview).toContainText('Spring honey is here');
      await expect(preview).toContainText('Our first honey of the season is ready.');
      await expect(preview).toContainText('honey');
      await expect(preview).toContainText('No cover image yet');
      await expect(page.locator('pre')).toHaveCount(0);
      const status = preview.getByLabel('Save as');
      await expect(status).toHaveValue('draft');
      await preview.getByText('Read the draft').click();
      await expect(preview).toContainText('The bees have been busy');
      await expectNoHorizontalOverflow(page);

      // The owner's Draft/Publish choice is what gets applied.
      await status.selectOption('published');
      const apply = page.waitForRequest((r) => r.url().includes('/api/owner/apply') && r.method() === 'POST');
      await page.getByRole('button', { name: 'Apply & deploy' }).click();
      const sent = (await apply).postDataJSON() as { changeSet: { articles: { status: string; tags: string[]; title: string }[] } };
      expect(sent.changeSet.articles[0]).toMatchObject({ status: 'published', tags: ['honey', 'spring'], title: 'Spring honey is here' });
    });

    test('SEO: own wording and buttons, audit in the prompt, suggestions only (nothing to apply)', async ({ page }) => {
      await openEditor(page, 'SEO');
      await expect(page.getByText('AI for SEO:')).toBeVisible();
      await expect(page.getByText('Ask me to check your SEO')).toBeVisible();
      for (const label of ['Check my SEO', 'Home title + description', 'Page title + description', 'Keyword ideas', 'Social share text']) {
        await expect(page.getByRole('button', { name: label, exact: true })).toBeVisible();
      }
      await expect(page.getByText('AI for blog posts:')).toHaveCount(0);

      const box = page.getByPlaceholder(/Ask about SEO/);
      await page.getByRole('button', { name: 'Page title + description', exact: true }).click();
      await expect(box).toHaveValue('Write a meta title and meta description for my ');

      await send(page, /Ask about SEO/, 'Prompt check');
      const log = page.getByTestId('owner-assistant-log');
      await expect(log).toContainText('blogSection=false productRules=false seoSection=true');
      await send(page, /Ask about SEO/, 'SEO audit check');
      // The audit in the prompt comes from the saved settings (the fixture has no SEO text yet).
      await expect(log).toContainText('Home page: title none; description none');

      await page.getByRole('button', { name: 'Check my SEO', exact: true }).click();
      await expect(log).toContainText('Your Home title is missing');
      await expect(log).toContainText('Copy a suggestion into the SEO fields above, then save.');
      await expect(page.getByText('Preview —')).toHaveCount(0);
      await expect(page.getByRole('button', { name: 'Apply & deploy' })).toHaveCount(0);
      await expectNoHorizontalOverflow(page);
    });

    test('Heroes: own wording and buttons, current heroes in the prompt, hero preview saves without deploying', async ({ page }) => {
      await openEditor(page, 'Pages and heroes');
      await expect(page.getByText('AI for pages and heroes:')).toBeVisible();
      for (const label of ['Hero heading + subline', 'Hero image idea', 'Rewrite About story', 'Tagline ideas', 'Page outline', 'Page title ideas', 'Section copy']) {
        await expect(page.getByRole('button', { name: label, exact: true })).toBeVisible();
      }
      await expect(page.getByText('Refresh home welcome')).toHaveCount(0);
      const box = page.getByPlaceholder(/Ask about a page/);
      await page.getByRole('button', { name: 'Hero heading + subline', exact: true }).click();
      await expect(box).toHaveValue('Write a hero heading and subline for my ');

      await send(page, /Ask about a page/, 'Prompt check');
      const log = page.getByTestId('owner-assistant-log');
      await expect(log).toContainText('blogSection=false productRules=false seoSection=false pagesSection=true');
      await send(page, /Ask about a page/, 'Hero audit check');
      await expect(log).toContainText('home: heading');

      await page.getByRole('button', { name: 'Hero image idea', exact: true }).click();
      await expect(log).toContainText('calm space on the left');
      await expect(page.getByText('Preview —')).toHaveCount(0);

      await send(page, /Ask about a page/, 'Write a hero heading and subline for my home page');
      await expect(page.getByText('Preview — Update the home hero')).toBeVisible({ timeout: 30_000 });
      const preview = page.getByTestId('owner-hero-preview-home');
      await expect(preview).toContainText('Fresh bread, baked at dawn');
      await expect(preview).toContainText('Shop bread');
      await expect(page.getByText('Nothing is deployed.')).toBeVisible();
      await expect(page.locator('pre')).toHaveCount(0);
      await expect(page.getByRole('button', { name: 'Apply & deploy' })).toHaveCount(0);
      await expectNoHorizontalOverflow(page);

      // The page reloads right after Apply, so read the answer inside the route.
      let status = 0;
      let body: { success?: boolean; configVersion?: number } = {};
      await page.route('**/api/owner/apply', async (route) => {
        const response = await route.fetch();
        status = response.status();
        body = (await response.json()) as typeof body;
        await route.fulfill({ response });
      });
      await page.getByRole('button', { name: 'Apply', exact: true }).click();
      await expect(page.getByRole('heading', { name: 'AI site editor' }).first()).toBeVisible({ timeout: 30_000 });
      await expect.poll(() => status).toBe(200);
      expect(body.success).toBe(true);
      expect(body.configVersion).toBeUndefined();

      // The page reloads; the hero fields now hold the saved text.
      await expect(page.getByRole('heading', { name: 'AI site editor' }).first()).toBeVisible({ timeout: 30_000 });
      await page.getByRole('button', { name: 'Pages and heroes', exact: true }).click();
      await expect(page.getByLabel('Heading', { exact: true })).toHaveValue('Fresh bread, baked at dawn', { timeout: 30_000 });
      await expect(page.getByLabel('Button label (optional)')).toHaveValue('Shop bread');
    });

    test('Pages: outline is a reply, About story is a readable preview that deploys', async ({ page }) => {
      await openEditor(page, 'Pages and heroes');
      const box = page.getByPlaceholder(/Ask about a page/);
      await page.getByRole('button', { name: 'Page outline', exact: true }).click();
      await expect(box).toHaveValue('Suggest an outline (the sections and what each one says) for my ');
      await send(page, /Ask about a page/, 'Suggest an outline for my home page');
      const log = page.getByTestId('owner-assistant-log');
      await expect(log).toContainText('Home page outline');
      await expect(log).toContainText('Pick a button above, or tell me which page you want to work on.');
      await expect(page.getByText('Preview —')).toHaveCount(0);

      await page.getByRole('button', { name: 'Rewrite About story', exact: true }).click();
      await expect(page.getByText('Preview — Rewrite the About story')).toBeVisible({ timeout: 30_000 });
      const about = page.getByTestId('owner-about-preview');
      await expect(about).toContainText('We bake bread every morning before sunrise.');
      await expect(about).toContainText('words');
      await expect(page.getByText('Applying this deploys your site')).toBeVisible();
      await expect(page.locator('pre')).toHaveCount(0);
      await expectNoHorizontalOverflow(page);

      const apply = page.waitForRequest((r) => r.url().includes('/api/owner/apply') && r.method() === 'POST');
      await page.getByRole('button', { name: 'Apply & deploy' }).click();
      const sent = (await apply).postDataJSON() as { changeSet: { siteConfig: { about: string } } };
      expect(sent.changeSet.siteConfig.about).toContain('We bake bread every morning');
    });

    test('Payments: plain explanations, current settings in the prompt, never a settings change', async ({ page }) => {
      await openEditor(page, 'Payments and shipping');
      await expect(page.getByText('AI for payments and shipping:')).toBeVisible();
      for (const label of ['Explain my options', 'Shipping note wording', 'Collection wording', 'Returns wording', 'Check my settings']) {
        await expect(page.getByRole('button', { name: label, exact: true })).toBeVisible();
      }
      await expect(page.getByText('Enable Yoco checkout')).toHaveCount(0);
      await expect(page.getByText('Flat-rate shipping R89')).toHaveCount(0);

      await send(page, /Ask about payments or shipping/, 'Prompt check');
      const log = page.getByTestId('owner-assistant-log');
      await expect(log).toContainText('blogSection=false productRules=false seoSection=false pagesSection=false paymentsSection=true');
      await send(page, /Ask about payments or shipping/, 'Payments audit check');
      await expect(log).toContainText('Settings seen: (what the owner has chosen now): Payment methods: cash');
      await expect(log).toContainText('Collection: allowed');

      await page.getByRole('button', { name: 'Collection wording', exact: true }).click();
      await expect(log).toContainText('pick it up from our shop');
      await send(page, /Ask about payments or shipping/, 'my sk_live secret key is abc');
      await expect(log).toContainText('do not share keys here');
      await expect(page.getByText('Preview —')).toHaveCount(0);
      await expect(page.getByRole('button', { name: /^Apply/ })).toHaveCount(0);
      await expectNoHorizontalOverflow(page);
    });

    test('Brand keeps the shared AI wording', async ({ page }) => {
      await openEditor(page, 'Brand');
      await expect(page.getByPlaceholder('Ask AI about brand…')).toBeVisible();
      await expect(page.getByText('AI for blog posts:')).toHaveCount(0);
      await send(page, 'Ask AI about brand…', 'Prompt check');
      await expect(page.getByTestId('owner-assistant-log')).toContainText('blogSection=false productRules=true');
    });
  });
}
