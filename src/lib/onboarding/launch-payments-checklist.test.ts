import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { emptyOnboardingState } from './types';
import {
  launchPaymentsChecklistVisible,
  launchPaymentsProviderLabels,
} from './launch-payments-checklist';

describe('launch payments checklist', () => {
  it('shows when online card checkout is accepted', () => {
    assert.equal(
      launchPaymentsChecklistVisible({
        ...emptyOnboardingState(),
        featureConsent: { online_card_checkout: true },
      }),
      true
    );
  });

  it('labels Yoco for card checkout choice', () => {
    assert.equal(
      launchPaymentsProviderLabels({
        ...emptyOnboardingState(),
        paymentProviderChoice: 'yoco',
      }),
      'Yoco'
    );
    assert.equal(
      launchPaymentsProviderLabels({
        ...emptyOnboardingState(),
        paymentProviderChoice: 'both',
      }),
      'Yoco'
    );
  });
});