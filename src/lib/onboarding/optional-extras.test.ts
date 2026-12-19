import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { emptyOnboardingState } from './types';
import {
  applyOptionalExtrasSelection,
  selectedOptionalExtraIds,
  syncOptionalExtrasSelectionDraft,
} from './optional-extras';

describe('optional extras selection draft', () => {
  it('persists selected ids and consent on grow plan', () => {
    const base = {
      ...emptyOnboardingState(),
      phase: 'optional_extras' as const,
      billingPlanId: 'grow' as const,
      siteMode: 'commerce' as const,
    };
    const drafted = syncOptionalExtrasSelectionDraft(base, [
      'custom_domain',
      'calcom_bookings',
    ]);
    assert.deepEqual(drafted.optionalExtrasSelectedIds, ['custom_domain', 'calcom_bookings']);
    assert.equal(drafted.featureConsent?.custom_domain, true);
    assert.equal(drafted.featureConsent?.calcom_bookings, true);
    assert.equal(drafted.optionalExtrasCompleted, undefined);

    const finalized = applyOptionalExtrasSelection(drafted, selectedOptionalExtraIds(drafted));
    assert.equal(finalized.optionalExtrasCompleted, true);
  });

  it('does not enable paid extras on free without plan upgrade', () => {
    const base = {
      ...emptyOnboardingState(),
      phase: 'optional_extras' as const,
      billingPlanId: 'free' as const,
      siteMode: 'commerce' as const,
    };
    const finalized = applyOptionalExtrasSelection(base, ['custom_domain', 'calcom_bookings']);
    assert.equal(finalized.featureConsent?.custom_domain, false);
    assert.equal(finalized.featureConsent?.calcom_bookings, false);
  });
});