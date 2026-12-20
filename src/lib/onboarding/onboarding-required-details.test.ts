import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { emptyOnboardingState } from './types';
import {
  buildSiteCloneOwnerNotes,
  hasRequiredOnboardingDetails,
  onboardingCapturedDetailsFromState,
} from './onboarding-required-details';

function completeState() {
  return {
    ...emptyOnboardingState(),
    companyName: 'Riverside Bakery',
    email: 'owner@bakery.test',
    contactEmail: 'shop@bakery.test',
    contactPhone: '0821234567',
    firstName: 'Jamie',
    lastName: 'Beggs',
    addressLine: '12 River Rd, Cape Town, 8001',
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
    const brief = buildSiteCloneOwnerNotes(captured!, 'Warm palette.');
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

describe('buildSiteCloneOwnerNotes', () => {
  it('includes captured fields and adaptation notes', () => {
    const captured = onboardingCapturedDetailsFromState(completeState());
    assert.ok(captured);
    const brief = buildSiteCloneOwnerNotes(captured!, 'Keep the hero layout.');
    assert.match(brief, /Riverside Bakery/);
    assert.match(brief, /shop@bakery\.test/);
    assert.match(brief, /Jamie Beggs/);
    assert.match(brief, /Keep the hero layout/);
  });
});