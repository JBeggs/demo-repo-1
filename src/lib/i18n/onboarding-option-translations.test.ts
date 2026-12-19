import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  ONBOARDING_OPTION_TRANSLATIONS,
  localizeOnboardingOption,
  registeredOnboardingOptionCanonicals,
} from './onboarding-option-copy';
import {
  BRAND_COLOR_OPTIONS,
  BUSINESS_TYPE_OPTIONS,
  LAYOUT_OPTIONS,
  PAYMENT_PROVIDER_OPTIONS,
  REVIEW_OPTIONS,
  SITE_FEATURE_OPTIONS,
} from '@/lib/onboarding/onboarding-option-lists';
import { ADDRESS_SKIP_OPTION, ONLINE_ONLY_ADDRESS_OPTION } from '@/lib/onboarding/onboarding-address';
import {
  PRODUCTS_ADD_ANOTHER_OPTION,
  PRODUCTS_ADD_LATER_OPTION,
  PRODUCTS_USE_DRAFT_DESCRIPTION_OPTION,
} from '@/lib/onboarding/onboarding-products';

const SCRIPTED = ['af', 'zu', 'xh'] as const;

const ALL_CANONICALS = [
  ...BUSINESS_TYPE_OPTIONS,
  ...BRAND_COLOR_OPTIONS,
  ...LAYOUT_OPTIONS,
  ...SITE_FEATURE_OPTIONS,
  ...PAYMENT_PROVIDER_OPTIONS,
  ...REVIEW_OPTIONS,
  'Yes',
  'No',
  'Skip',
  'Write it for me',
  ADDRESS_SKIP_OPTION,
  ONLINE_ONLY_ADDRESS_OPTION,
  'Generate logo with AI',
  'Generate banner with AI',
  'Skip logo for now',
  'Skip banner for now',
  'Upload my logo',
  'Upload my banner',
  PRODUCTS_ADD_LATER_OPTION,
  PRODUCTS_ADD_ANOTHER_OPTION,
  PRODUCTS_USE_DRAFT_DESCRIPTION_OPTION,
  'Continue to review',
] as const;

describe('onboarding option translations', () => {
  it('registered canonicals match exported option lists', () => {
    const registered = new Set(registeredOnboardingOptionCanonicals());
    for (const c of ALL_CANONICALS) {
      assert.ok(registered.has(c), `missing from registered set: ${c}`);
    }
  });

  it('every canonical has af, zu, and xh labels', () => {
    for (const canonical of ALL_CANONICALS) {
      const row = ONBOARDING_OPTION_TRANSLATIONS[canonical];
      assert.ok(row, `no translation row for ${canonical}`);
      for (const lang of SCRIPTED) {
        assert.ok(row[lang]?.trim(), `${canonical} missing ${lang}`);
        assert.equal(row.en, canonical);
      }
    }
  });

  it('localizes business types for Afrikaans', () => {
    assert.equal(
      localizeOnboardingOption('Bakery & food', 'af'),
      ONBOARDING_OPTION_TRANSLATIONS['Bakery & food'].af
    );
    assert.notEqual(localizeOnboardingOption('Bakery & food', 'af'), 'Bakery & food');
  });
});