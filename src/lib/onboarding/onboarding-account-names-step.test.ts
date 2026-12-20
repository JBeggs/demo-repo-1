import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { runScriptedOnboardingTurn } from '@/lib/server/onboarding-script';
import { uiString } from '@/lib/i18n/onboarding-ui';
import { onboardingInputPlaceholder } from './onboarding-input-placeholder';
import { OPTIONAL_EXTRAS_CONTINUE_TOKEN, OPTIONAL_EXTRAS_SKIP_TOKEN } from './optional-extras';
import { emptyOnboardingState, type ChatMessage, type OnboardingState } from './types';

const LANGS = ['en', 'af', 'zu', 'xh'] as const;
type Lang = (typeof LANGS)[number];

function userMsg(content: string): ChatMessage {
  return { id: 'u-' + content, role: 'user', content, createdAt: 1 };
}

function namesState(lang: Lang, extra: Partial<OnboardingState> = {}): OnboardingState {
  return {
    ...emptyOnboardingState(),
    chatLanguage: lang,
    billingPlanId: 'free',
    email: 'owner@test.co.za',
    phase: 'account_names',
    ...extra,
  };
}

describe('account names: first name then surname, never together', () => {
  for (const lang of LANGS) {
    it(lang + ': two separate prompts, localized, then password', () => {
      const first = uiString(lang, 'accountFirstNamePrompt');
      const last = uiString(lang, 'accountLastNamePrompt');
      assert.notEqual(first, last);
      if (lang !== 'en') {
        assert.notEqual(first, uiString('en', 'accountFirstNamePrompt'));
        assert.notEqual(last, uiString('en', 'accountLastNamePrompt'));
        assert.notEqual(uiString(lang, 'accountFirstNameInvalid'), uiString('en', 'accountFirstNameInvalid'));
        assert.notEqual(uiString(lang, 'accountLastNameInvalid'), uiString('en', 'accountLastNameInvalid'));
      }
      const ask = runScriptedOnboardingTurn([], namesState(lang));
      assert.equal(ask.assistantMessage, first);

      const afterFirst = runScriptedOnboardingTurn([userMsg('jody')], namesState(lang));
      assert.equal(afterFirst.state.firstName, 'jody');
      assert.equal(afterFirst.state.lastName, undefined);
      assert.equal(afterFirst.state.phase, 'account_names');
      assert.equal(afterFirst.assistantMessage, last);
      assert.equal(onboardingInputPlaceholder(afterFirst.state), last);

      const afterLast = runScriptedOnboardingTurn([userMsg('beggs')], afterFirst.state);
      assert.equal(afterLast.state.firstName, 'jody');
      assert.equal(afterLast.state.lastName, 'beggs');
      assert.equal(afterLast.state.phase, 'account_password');
    });

    it(lang + ': invalid input re-asks the same single question', () => {
      const badFirst = runScriptedOnboardingTurn([userMsg('1234')], namesState(lang));
      assert.equal(badFirst.assistantMessage, uiString(lang, 'accountFirstNameInvalid'));
      assert.equal(badFirst.state.firstName, undefined);
      const badLast = runScriptedOnboardingTurn([userMsg('a@b.co')], namesState(lang, { firstName: 'Jody' }));
      assert.equal(badLast.assistantMessage, uiString(lang, 'accountLastNameInvalid'));
      assert.equal(badLast.state.lastName, undefined);
    });
  }
});

describe('after saving optional extras the chat stays silent', () => {
  const doneState = (lang: Lang): OnboardingState => ({
    ...emptyOnboardingState(),
    chatLanguage: lang,
    billingPlanId: 'grow',
    email: 'o@t.co.za',
    firstName: 'A',
    lastName: 'B',
    password: 'secret12',
    companyName: 'Harbor Cafe',
    whatYouSell: 'Coffee',
    addressLine: '1 Main Rd',
    contactEmail: 's@t.co.za',
    contactPhoneSkipped: true,
    brandColor: '#0d9488',
    brandColorsConfirmed: true,
    layout: 'modern',
    layoutConfirmed: true,
    contextSkipped: {
      target_customers: true,
      tone: true,
      usp: true,
      service_area: true,
      hours: true,
      social: true,
      cta: true,
    },
    siteMode: 'commerce',
    products: [{ localId: '1', name: 'Latte', price: '35', description: 'Hot', confirmed: true }],
    productsSkipped: false,
    optionalExtrasCompleted: true,
    featureConsent: {},
    phase: 'optional_extras',
  });

  for (const lang of LANGS) {
    it(lang + ': save, skip and back-to-review send no assistant text', () => {
      for (const token of [OPTIONAL_EXTRAS_CONTINUE_TOKEN, OPTIONAL_EXTRAS_SKIP_TOKEN]) {
        const turn = runScriptedOnboardingTurn([userMsg(token)], doneState(lang));
        assert.equal(turn.assistantMessage, '', lang + ' ' + token);
        assert.equal(turn.state.phase, 'open_chat');
      }
      const back = runScriptedOnboardingTurn([userMsg('go to review')], {
        ...doneState(lang),
        phase: 'open_chat',
      });
      assert.equal(back.assistantMessage, '');
      assert.equal(back.state.phase, 'review');
    });
  }
});
