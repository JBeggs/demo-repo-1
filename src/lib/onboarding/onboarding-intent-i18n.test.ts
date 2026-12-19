import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { uiString } from '@/lib/i18n/onboarding-ui';
import { localizeOnboardingOption } from '@/lib/i18n/onboarding-option-copy';
import {
  isAddLaterIntent,
  isAddAnotherProductIntent,
  isUseDraftDescriptionIntent,
  isOnboardingSkipIntent,
  isPageContentWriteIntent,
  isPageContentSkipIntent,
  resolveOnboardingIntentText,
} from './onboarding-intent-resolve';
import { runScriptedOnboardingTurn } from '@/lib/server/onboarding-script';
import type { ChatMessage } from './types';
import { stateAtProductsPhase } from './onboarding-test-fixtures';
import { parseFeatureConsentReply } from '@/lib/commerce/feature-consent';
import { PAGE_CONTENT_SKIP, PAGE_CONTENT_WRITE } from './onboarding-page-content';

const LANGS = ['af', 'zu', 'xh'] as const;

function userMsg(content: string): ChatMessage {
  return { id: `u-${content.length}`, role: 'user', content, createdAt: Date.now() };
}

describe('onboarding intent — canonical values (af, zu, xh)', () => {
  for (const lang of LANGS) {
    it(`${lang}: products add-later (UI label and internal token)`, () => {
      const label = uiString(lang, 'productsAddLater');
      assert.equal(resolveOnboardingIntentText(label, 'products', lang), '__products_later__');
      assert.equal(isAddLaterIntent(label, lang), true);
      assert.equal(isAddLaterIntent('__products_later__', lang), true);

      const turn = runScriptedOnboardingTurn([userMsg(label)], stateAtProductsPhase(lang));
      assert.equal(turn.state.productsSkipped, true);
      assert.equal(turn.state.products.length, 0);
      assert.equal(turn.state.phase, 'optional_extras');
      assert.ok(!turn.assistantMessage.toLowerCase().includes('zar'));
    });

    it(`${lang}: add another product`, () => {
      const label = uiString(lang, 'productsAddAnother');
      assert.equal(
        resolveOnboardingIntentText(label, 'products', lang),
        '__products_another__'
      );
      assert.equal(isAddAnotherProductIntent(label, lang), true);
    });

    it(`${lang}: use draft description`, () => {
      const label = uiString(lang, 'productsUseDraftDescription');
      assert.equal(
        resolveOnboardingIntentText(label, 'products', lang),
        '__products_use_draft__'
      );
      assert.equal(isUseDraftDescriptionIntent(label, lang), true);
    });

    it(`${lang}: skip intent (products photo/stock and context)`, () => {
      const skip = localizeOnboardingOption('Skip', lang);
      assert.equal(isOnboardingSkipIntent(skip, lang), true);
      assert.equal(
        resolveOnboardingIntentText(skip, 'products', lang),
        'Skip'
      );
    });

    it(`${lang}: page content write / skip`, () => {
      const write = localizeOnboardingOption(PAGE_CONTENT_WRITE, lang);
      const skip = localizeOnboardingOption(PAGE_CONTENT_SKIP, lang);
      assert.equal(isPageContentWriteIntent(write, lang), true);
      assert.equal(isPageContentSkipIntent(skip, lang), true);
    });

    it(`${lang}: feature consent yes / no / skip`, () => {
      const yes = localizeOnboardingOption('Yes', lang);
      const no = localizeOnboardingOption('No', lang);
      const skip = localizeOnboardingOption('Skip', lang);
      assert.equal(parseFeatureConsentReply(yes, lang), true);
      assert.equal(parseFeatureConsentReply(no, lang), false);
      assert.equal(parseFeatureConsentReply(skip, lang), false);
    });

    it(`${lang}: generate logo with AI`, () => {
      const label = localizeOnboardingOption('Generate logo with AI', lang);
      assert.equal(resolveOnboardingIntentText(label, 'logo', lang), '__gen_logo__');
    });
  }
});