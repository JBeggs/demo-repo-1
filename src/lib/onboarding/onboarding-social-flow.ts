import { uiString } from '@/lib/i18n/onboarding-ui';
import type { OnboardingPhase, OnboardingState } from './types';
import type { SocialSessionPublic } from '@/lib/server/social-auth-types';

export function onboardingStateWithSocialSession(
  state: OnboardingState,
  session: SocialSessionPublic
): OnboardingState {
  return {
    ...state,
    phase: 'social_confirm',
    socialProfilePending: true,
    socialAuthConfirmed: false,
    socialProvider: session.provider,
    socialProviderName: session.provider_name,
    socialEmailExists: session.email_exists,
    email: session.email,
    firstName: session.first_name || state.firstName,
    lastName: session.last_name || state.lastName,
    authMode: 'social',
    ownerEmailUseExistingAccount: session.email_exists,
  };
}

export function nextPhaseAfterSocialConfirmYes(state: OnboardingState): OnboardingPhase {
  const hasFirst = Boolean(state.firstName?.trim());
  const hasLast = Boolean(state.lastName?.trim());
  if (!hasFirst || !hasLast) return 'account_names';
  return 'company_name';
}

export function applySocialConfirmYes(state: OnboardingState): OnboardingState {
  return {
    ...state,
    socialProfilePending: false,
    socialAuthConfirmed: true,
    authMode: 'social',
    ownerEmailUseExistingAccount: Boolean(state.socialEmailExists),
    password: undefined,
    phase: nextPhaseAfterSocialConfirmYes(state),
  };
}

export function applySocialConfirmEdit(state: OnboardingState): OnboardingState {
  return {
    ...state,
    socialProfilePending: false,
    socialAuthConfirmed: true,
    socialProfileEditMode: true,
    socialEditPhase: 'first_name',
    socialEditOriginalEmail: state.email,
    authMode: 'social',
    phase: 'account_names',
  };
}

export function clearSocialProfileEditMode(state: OnboardingState): OnboardingState {
  return {
    ...state,
    socialProfileEditMode: undefined,
    socialEditPhase: undefined,
    socialEditOriginalEmail: undefined,
    socialProfilePending: false,
    socialAuthConfirmed: true,
  };
}

/** If owner changes away from the social email, drop social auth for manual password path. */
export function socialConfirmAssistantMessage(state: OnboardingState): string {
  const lang = state.chatLanguage;
  const provider = state.socialProviderName || state.socialProvider || 'social';
  const first = state.firstName?.trim() || '';
  const last = state.lastName?.trim() || '';
  const name = [first, last].filter(Boolean).join(' ') || '—';
  const lines = [
    uiString(lang, 'socialConfirmProviderLine').replace('{provider}', provider),
    uiString(lang, 'socialConfirmNameLine').replace('{name}', name),
    uiString(lang, 'socialConfirmEmailLine').replace('{email}', state.email || '—'),
  ];
  if (!last) {
    lines.push(uiString(lang, 'socialConfirmMissingSurnameNote').replace('{provider}', provider));
  }
  lines.push('', uiString(lang, 'socialConfirmPrompt'));
  return lines.join('\n');
}

export function reconcileAuthModeAfterEmailEdit(
  state: OnboardingState,
  previousEmail: string | undefined,
  nextEmail: string
): OnboardingState {
  if (state.authMode !== 'social') return state;
  const prev = previousEmail?.trim().toLowerCase();
  const next = nextEmail.trim().toLowerCase();
  if (prev && next && prev !== next) {
    return {
      ...state,
      authMode: 'password',
      socialProfilePending: false,
      socialAuthConfirmed: false,
      socialProvider: undefined,
      socialProviderName: undefined,
      socialEmailExists: undefined,
      password: undefined,
    };
  }
  return state;
}