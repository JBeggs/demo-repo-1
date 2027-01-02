import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { uiString } from '@/lib/i18n/onboarding-ui';
import { onboardingInputPlaceholder } from './onboarding-input-placeholder';
import { emptyOnboardingState, type OnboardingState } from './types';

function editState(extra: Partial<OnboardingState> = {}): OnboardingState {
  return {
    ...emptyOnboardingState(),
    chatLanguage: 'en',
    billingPlanId: 'free',
    email: 'thandi@example.com',
    firstName: 'Thandi',
    lastName: 'Nkosi',
    authMode: 'social',
    socialProfileEditMode: true,
    socialEditOriginalEmail: 'thandi@example.com',
    ...extra,
  };
}

describe('onboardingInputPlaceholder social edit mode', () => {
  it('uses first-name placeholder on account_names when socialEditPhase is first_name', () => {
    const state = editState({
      phase: 'account_names',
      socialEditPhase: 'first_name',
    });
    assert.equal(
      onboardingInputPlaceholder(state),
      uiString('en', 'accountFirstNamePrompt')
    );
  });

  it('uses surname placeholder on account_names when socialEditPhase is last_name', () => {
    const state = editState({
      phase: 'account_names',
      socialEditPhase: 'last_name',
    });
    assert.equal(
      onboardingInputPlaceholder(state),
      uiString('en', 'accountLastNamePrompt')
    );
  });

  it('does not switch to surname placeholder just because firstName is already set', () => {
    const state = editState({
      phase: 'account_names',
      socialEditPhase: 'first_name',
      firstName: 'Thandi',
    });
    assert.equal(
      onboardingInputPlaceholder(state),
      uiString('en', 'accountFirstNamePrompt')
    );
    assert.notEqual(
      onboardingInputPlaceholder(state),
      uiString('en', 'accountLastNamePrompt')
    );
  });

  it('uses email placeholder on account_email when socialEditPhase is email', () => {
    const state = editState({
      phase: 'account_email',
      socialEditPhase: 'email',
    });
    assert.equal(onboardingInputPlaceholder(state), uiString('en', 'placeholderOwnerEmail'));
  });
});