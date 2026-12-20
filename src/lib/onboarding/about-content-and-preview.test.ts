import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { runScriptedOnboardingTurn } from '@/lib/server/onboarding-script';
import { aboutContentForState, aboutMarkdown } from './about-content';
import { onboardingOwnerPreviewContent } from './onboarding-owner-preview-content';
import { stateAtProductsPhase } from './onboarding-test-fixtures';
import { storeLayoutLabel } from '@/lib/i18n/onboarding-assistant-copy';
import { PRODUCTS_ADD_LATER_OPTION } from './onboarding-products';
import { emptyOnboardingState } from './types';

const ABOUT_INTRO = 'I-Indlu Yobusi igxile kwikhaya negadi.';

describe('published About text is the localized intro, never the canonical English option', () => {
  for (const lang of ['af', 'zu', 'xh'] as const) {
    it(`finishing products in ${lang} stores the About intro, not "Home & garden"`, () => {
      const base = stateAtProductsPhase(lang);
      const state = {
        ...base,
        whatYouSell: 'Home & garden',
        description: 'Home & garden',
        pageContent: { about: { title: 'A', heading: 'A', intro: ABOUT_INTRO } },
      };
      const turn = runScriptedOnboardingTurn(
        [{ id: 'u1', role: 'user', content: PRODUCTS_ADD_LATER_OPTION, createdAt: 1 }],
        state
      );
      assert.equal(turn.state.aboutContent, ABOUT_INTRO);
    });
  }

  it('with no About intro, the description is localized', () => {
    const base = { ...emptyOnboardingState(), chatLanguage: 'xh', description: 'Home & garden' };
    assert.equal(aboutContentForState(base), 'Ikhaya negadi');
    assert.equal(aboutContentForState({ ...base, chatLanguage: 'af' }), 'Huis & tuin');
    assert.equal(aboutContentForState({ ...base, chatLanguage: 'en' }), 'Home & garden');
  });

  it('a stale English aboutContent is not what gets published', () => {
    const state = {
      ...emptyOnboardingState(),
      chatLanguage: 'xh',
      aboutContent: 'Home & garden',
      description: 'Home & garden',
      pageContent: { about: { title: 'A', heading: 'A', intro: ABOUT_INTRO } },
    };
    assert.equal(aboutContentForState(state), ABOUT_INTRO);
  });
});

describe('live preview shows the wizard language', () => {
  it('hero heading, intro and CTA are localized when they hold canonical option text', () => {
    const state = {
      ...emptyOnboardingState(),
      chatLanguage: 'xh',
      companyName: 'Indlu',
      whatYouSell: 'Home & garden',
      description: 'Home & garden',
      primaryCta: 'Shop now',
    };
    const c = onboardingOwnerPreviewContent(state);
    assert.equal(c.heroHeading, 'Ikhaya negadi');
    assert.equal(c.heroIntro, 'Ikhaya negadi');
    assert.doesNotMatch(`${c.heroHeading} ${c.heroIntro} ${c.primaryCta}`, /Home & garden/);
  });

  it('layout names in the preview card are localized', () => {
    assert.equal(storeLayoutLabel('xh', 'modern'), 'Ezanamhlanje');
    assert.equal(storeLayoutLabel('zu', 'modern'), 'Yesimanje');
    assert.equal(storeLayoutLabel('af', 'modern'), 'Moderne');
  });
});

describe('published about.md heading is in the site language', () => {
  const cases: Array<[string, string]> = [
    ['en', '# About Green Co'],
    ['af', '# Oor Green Co'],
    ['zu', '# Mayelana no-Green Co'],
    ['xh', '# Malunga ne-Green Co'],
  ];
  for (const [lang, heading] of cases) {
    it(`${lang}: ${heading}`, () => {
      const md = aboutMarkdown(lang, 'Green Co', 'Body text.');
      assert.equal(md, `${heading}\n\nBody text.\n`);
    });
  }
});
