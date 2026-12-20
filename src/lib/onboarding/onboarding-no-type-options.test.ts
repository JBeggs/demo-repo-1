import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import type { OnboardingPhase, OnboardingState } from './types';
import { emptyOnboardingState } from './types';
import { onboardingOptionsForPhase } from './onboarding-options';

/** Buttons that only tell the user to type instead of offering a real choice. */
const TYPE_TO_ANSWER_PATTERN =
  /\btype my\b|\bi'll type\b|\bi will type\b|\btik my maatskappy\b|\bthayipha igama lenkampani\b|\bchwetheza igama lenkampani\b/i;

const LANGS = ['en', 'af', 'zu', 'xh'] as const;

function sampleStatesForPhase(phase: OnboardingPhase): OnboardingState[] {
  const base: OnboardingState = {
    ...emptyOnboardingState(),
    chatLanguage: 'en',
    phase,
    email: 'o@test.co.za',
    password: 'secret12',
    companyName: 'Shop',
    whatYouSell: 'Goods',
    brandColor: '#4F46E5',
    layout: 'modern',
  };
  switch (phase) {
    case 'address':
      return [
        { ...base, addressCollectField: 'street' },
        { ...base, addressCollectField: 'suburb' },
        { ...base, addressCollectField: 'postal' },
      ];
    case 'contact':
      return [
        { ...base, contactCollectField: 'email', email: 'o@test.co.za' },
        { ...base, contactCollectField: 'phone' },
      ];
    case 'logo':
      return [
        { ...base, brandingStep: 'logo_intro' },
        { ...base, brandingStep: 'logo_pick' },
        { ...base, brandingStep: 'banner_intro' },
      ];
    case 'products':
      return [
        { ...base, productCollectStep: 'intro' },
        { ...base, productCollectStep: 'name' },
        { ...base, productCollectStep: 'after_item' },
        { ...base, productCollectStep: 'photo' },
      ];
    default:
      return [base];
  }
}

const PHASES_WITH_OPTIONS: OnboardingPhase[] = [
  'language',
  'account_email',
  'company_name',
  'what_you_sell',
  'business_context',
  'page_content',
  'address',
  'contact',
  'social',
  'brand_colors',
  'logo',
  'layout',
  'products',
  'review',
  'payments_providers',
  'feature_consent',
];

describe('onboarding quick options — no type-to-answer chips', () => {
  it('free-text steps expose no quick-reply buttons', () => {
    for (const lang of LANGS) {
      for (const phase of ['account_email', 'company_name'] as const) {
        const state = { ...emptyOnboardingState(), chatLanguage: lang, phase };
        const { options, hint } = onboardingOptionsForPhase(phase, state);
        assert.deepEqual(options, [], `${phase} (${lang}) should have no chips`);
        assert.equal(hint, '', `${phase} (${lang}) should not show tap hint`);
      }
    }
  });

  it('no option label matches a type-my / I will type pattern', () => {
    const offenders: string[] = [];
    for (const lang of LANGS) {
      for (const phase of PHASES_WITH_OPTIONS) {
        for (const state of sampleStatesForPhase(phase)) {
          const withLang = { ...state, chatLanguage: lang };
          const { options } = onboardingOptionsForPhase(phase, withLang);
          for (const label of options) {
            if (TYPE_TO_ANSWER_PATTERN.test(label)) {
              offenders.push(`${lang}/${phase}: ${label}`);
            }
          }
        }
      }
    }
    assert.deepEqual(offenders, []);
  });
});