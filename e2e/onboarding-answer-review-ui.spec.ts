import { test, expect } from '@playwright/test';
import { copyFileSync } from 'fs';
import path from 'path';
import { gotoOnboardingHome } from './helpers/onboarding-progress';

const launched = path.join(__dirname, 'fixtures', 'site-config.json');
const unlaunched = path.join(__dirname, 'fixtures', 'site-config-unlaunched.json');
const rootConfig = path.join(__dirname, '..', 'site-config.json');

const aboutOld = { title: 'Malunga', heading: 'Malunga nathi', intro: 'Sithengisa zonke kwiAfirka.' };
const state = {
  phase: 'answer_review',
  chatLanguage: 'xh',
  billingPlanId: 'grow',
  companyName: 'Indlu Yobusi',
  whatYouSell: 'Ubusi baseAfirka',
  description: 'Ubusi bemvelo baseAfirka.',
  email: 'owner@indlu.test',
  password: 'secret12secret',
  contactEmail: 'bad-email',
  addressLine: '12 Main St',
  brandColor: '#7c3aed',
  layout: 'modern',
  siteMode: 'commerce',
  productsSkipped: true,
  aboutContent: aboutOld.intro,
  pageContent: {
    about: aboutOld,
    shop: { title: 'Evenkileni', heading: 'Evenkileni', intro: 'Ubusi baseAfirka bufikile.' },
  },
};

const proposals = [
  {
    id: 'fix-1',
    source: 'rules',
    field: 'contactEmail',
    fieldLabel: 'I-imeyile yoqhagamshelwano',
    currentValue: 'bad-email',
    suggestedValue: '',
    reason: 'I-imeyile yoqhagamshelwano kufuneka ibe yidilesi echanekileyo abathengi abanokuyisebenzisa.',
  },
  {
    id: 'fix-2',
    source: 'ai',
    field: 'pageContent.about',
    fieldLabel: 'Iphepha elithi Malunga',
    currentValue: JSON.stringify(aboutOld),
    suggestedValue: JSON.stringify({ ...aboutOld, intro: 'Sithengisa zonke kwiAfrika.' }),
    reason: 'Ukupela: kwiAfirka → kwiAfrika',
  },
];

test.use({ viewport: { width: 390, height: 844 } });
test.afterEach(() => copyFileSync(launched, rootConfig));

test('(AR1) answer review: no Accept on a note-only proposal; accepting a typo fix reaches the Business fields, shop intro and About text', async ({
  page,
}) => {
  copyFileSync(unlaunched, rootConfig);
  await page.route('**/api/onboarding/answer-review', async (route) => {
    await route.fulfill({
      contentType: 'application/json',
      body: JSON.stringify({ proposals, aiStatus: 'ok', usedOwnerAiAllowance: false }),
    });
  });
  await gotoOnboardingHome(page);
  await page.request.put('/api/onboarding/progress', {
    data: { state, messages: [], screen: 'answer_review' },
  });
  await page.reload();

  const panel = page.getByTestId('onboarding-answer-review-panel');
  await expect(panel).toBeVisible({ timeout: 30_000 });
  const cards = panel.locator('div.rounded-lg.border');
  await expect(cards).toHaveCount(2);

  // Note-only proposal: localized hint, no Accept / Reject.
  await expect(cards.nth(0).getByText('I-imeyile yoqhagamshelwano').first()).toBeVisible();
  await expect(cards.nth(0).getByTestId('answer-review-info-only')).toBeVisible();
  await expect(cards.nth(0).getByRole('button')).toHaveCount(0);
  // Real suggestion: Accept + Reject.
  await expect(cards.nth(1).getByRole('button')).toHaveCount(2);
  await expect(panel).not.toContainText(/Accept|Reject|Contact email|About page/);

  await panel.getByTestId('answer-review-accept-all').click();
  await panel.getByTestId('answer-review-continue').click();

  await expect
    .poll(
      async () =>
        page.evaluate(() => {
          const j = JSON.parse(localStorage.getItem('sitebuilder_onboarding_progress_v1') || 'null');
          const s = j?.state;
          return s
            ? [s.whatYouSell, s.description, s.aboutContent, s.pageContent?.shop?.intro, s.pageContent?.about?.intro]
            : null;
        }),
      { timeout: 20_000 }
    )
    .toEqual([
      'Ubusi baseAfrika',
      'Ubusi bemvelo baseAfrika.',
      'Sithengisa zonke kwiAfrika.',
      'Ubusi baseAfrika bufikile.',
      'Sithengisa zonke kwiAfrika.',
    ]);
});
