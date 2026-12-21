import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { emptyOnboardingState } from './types';
import {
  buildSiteCloneOwnerNotes,
  canOfferOnboardingSiteClone,
  hasCompletedOnboardingQuestions,
  hasRequiredOnboardingDetails,
  onboardingCapturedDetailsFromState,
} from './onboarding-required-details';

function completeState(
  phase: import('./types').OnboardingPhase = 'review'
) {
  return {
    ...emptyOnboardingState(),
    phase,
    companyName: 'Riverside Bakery',
    email: 'owner@bakery.test',
    contactEmail: 'shop@bakery.test',
    contactPhone: '0821234567',
    firstName: 'Jamie',
    lastName: 'Beggs',
    addressLine: '12 River Rd, Cape Town, 8001',
    whatYouSell: 'Artisan bread',
    billingPlanId: 'grow' as const,
    brandColor: '#8B4513',
    secondaryColor: '#F5E6D3',
    layout: 'modern' as const,
    optionalExtrasCompleted: true,
    products: [
      {
        localId: '1',
        name: 'Sourdough',
        price: '45',
        description: 'Daily loaf',
        confirmed: true,
      },
    ],
  };
}

describe('hasRequiredOnboardingDetails', () => {
  it('is false when any core field is missing', () => {
    const base = completeState();
    assert.equal(hasRequiredOnboardingDetails(base), true);

    assert.equal(
      hasRequiredOnboardingDetails({ ...base, companyName: '' }),
      false
    );
    assert.equal(
      hasRequiredOnboardingDetails({ ...base, contactEmail: undefined, email: undefined }),
      false
    );
    assert.equal(
      hasRequiredOnboardingDetails({ ...base, contactPhone: undefined }),
      true
    );
    assert.equal(
      hasRequiredOnboardingDetails({ ...base, contactPhone: 'not-a-phone' }),
      false
    );
    assert.equal(
      hasRequiredOnboardingDetails({
        ...base,
        addressLine: undefined,
        addressParts: undefined,
      }),
      false
    );
  });

  it('allows skipped phone when email and address are complete', () => {
    const state = {
      ...completeState(),
      contactPhone: undefined,
      contactPhoneSkipped: true,
    };
    assert.equal(hasRequiredOnboardingDetails(state), true);
    const captured = onboardingCapturedDetailsFromState(state);
    assert.ok(captured);
    assert.equal(captured!.phone, undefined);
    const brief = buildSiteCloneOwnerNotes(captured!, state, 'Warm palette.');
    assert.match(brief, /shop@bakery\.test/);
    assert.ok(!brief.includes('Phone:'));
  });

  it('is true with online-only address and valid contact fields', () => {
    const state = {
      ...completeState(),
      addressLine: undefined,
      addressParts: { onlineOnly: true },
    };
    assert.equal(hasRequiredOnboardingDetails(state), true);
    const captured = onboardingCapturedDetailsFromState(state);
    assert.ok(captured);
    assert.match(captured!.address, /online only/i);
  });
});

describe('canOfferOnboardingSiteClone', () => {
  const midFlowPhases = [
    'contact',
    'brand_colors',
    'products',
    'optional_extras',
  ] as const;

  for (const phase of midFlowPhases) {
    it(`is false during ${phase} even with required details`, () => {
      const state = completeState(phase);
      assert.equal(hasRequiredOnboardingDetails(state), true);
      assert.equal(canOfferOnboardingSiteClone(state), false);
    });
  }

  const reviewPhases = ['answer_review', 'review', 'open_chat', 'complete'] as const;

  for (const phase of reviewPhases) {
    it(`is true on ${phase} when optional fields were skipped`, () => {
      const state = {
        ...completeState(phase),
        contactPhone: undefined,
        contactPhoneSkipped: true,
        productsSkipped: true,
        products: [],
        optionalExtrasCompleted: true,
      };
      assert.equal(hasCompletedOnboardingQuestions(state), true);
      assert.equal(canOfferOnboardingSiteClone(state), true);
      assert.ok(onboardingCapturedDetailsFromState(state));
    });
  }
});

describe('buildSiteCloneOwnerNotes', () => {
  it('includes captured fields, onboarding context, and adaptation notes', () => {
    const state = completeState('review');
    const captured = onboardingCapturedDetailsFromState(state);
    assert.ok(captured);
    const brief = buildSiteCloneOwnerNotes(captured!, state, 'Keep the hero layout.');
    assert.match(brief, /Riverside Bakery/);
    assert.match(brief, /shop@bakery\.test/);
    assert.match(brief, /Jamie Beggs/);
    assert.match(brief, /Artisan bread/);
    assert.match(brief, /Sourdough/);
    assert.match(brief, /#8B4513/);
    assert.match(brief, /modern/);
    assert.match(brief, /Keep the hero layout/);
  });
});