import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  applySocialConfirmEdit,
  applySocialConfirmYes,
  nextPhaseAfterSocialConfirmYes,
  onboardingStateWithSocialSession,
  reconcileAuthModeAfterEmailEdit,
} from './onboarding-social-flow';
import { emptyOnboardingState } from './types';
import {
  SOCIAL_CONFIRM_EDIT_TOKEN,
  SOCIAL_CONFIRM_YES_TOKEN,
  socialConfirmEditLabel,
  socialConfirmYesLabel,
} from './social-auth-tokens';

const session = {
  provider: 'google' as const,
  provider_name: 'Google',
  first_name: 'Sam',
  last_name: 'Social',
  email: 'sam@example.com',
  email_exists: false,
  has_proof: true as const,
};

describe('onboarding social flow', () => {
  it('OAuth return maps session into social_confirm state', () => {
    const base = {
      ...emptyOnboardingState(),
      chatLanguage: 'en',
      billingPlanId: 'free' as const,
      phase: 'account_email' as const,
    };
    const next = onboardingStateWithSocialSession(base, session);
    assert.equal(next.phase, 'social_confirm');
    assert.equal(next.authMode, 'social');
    assert.equal(next.email, 'sam@example.com');
    assert.equal(next.socialProfilePending, true);
  });

  it('yes continue skips to company_name when names are present', () => {
    const state = onboardingStateWithSocialSession(emptyOnboardingState(), session);
    const confirmed = applySocialConfirmYes(state);
    assert.equal(confirmed.phase, 'company_name');
    assert.equal(confirmed.socialAuthConfirmed, true);
    assert.equal(confirmed.password, undefined);
  });

  it('yes continue asks only for missing surname', () => {
    const state = onboardingStateWithSocialSession(emptyOnboardingState(), {
      ...session,
      last_name: '',
    });
    assert.equal(nextPhaseAfterSocialConfirmYes(state), 'account_names');
  });

  it('edit details keeps social auth and opens name flow', () => {
    const state = onboardingStateWithSocialSession(emptyOnboardingState(), session);
    const edited = applySocialConfirmEdit(state);
    assert.equal(edited.phase, 'account_names');
    assert.equal(edited.authMode, 'social');
    assert.equal(edited.socialProfileEditMode, true);
    assert.equal(edited.socialEditPhase, 'first_name');
    assert.equal(edited.socialEditOriginalEmail, 'sam@example.com');
    assert.equal(edited.socialAuthConfirmed, true);
  });

  it('changing email away from social clears auth mode', () => {
    const state = {
      ...onboardingStateWithSocialSession(emptyOnboardingState(), session),
      socialAuthConfirmed: true,
    };
    const next = reconcileAuthModeAfterEmailEdit(state, 'sam@example.com', 'other@example.com');
    assert.equal(next.authMode, 'password');
    assert.equal(next.socialProvider, undefined);
  });

  it('social confirm token labels are localized', () => {
    assert.equal(socialConfirmYesLabel('en'), 'Yes, continue');
    assert.ok(socialConfirmEditLabel('af').length > 0);
  });

  it('internal confirm tokens stay stable', () => {
    assert.equal(SOCIAL_CONFIRM_YES_TOKEN, '__social_confirm_yes__');
    assert.equal(SOCIAL_CONFIRM_EDIT_TOKEN, '__social_confirm_edit__');
  });
});