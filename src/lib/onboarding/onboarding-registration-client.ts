import type { RegistrationAvailabilityKind } from '@/lib/server/onboarding-registration-check';
import type { OnboardingState } from './types';
import {
  contactPhoneRegistrationStamp,
  isOwnerEmailDifferentIntent,
  isOwnerEmailMyAccountIntent,
  ownerEmailRegistrationStamp,
} from './onboarding-registration-tokens';
import { parseEmailInput, parseSaPhoneInput } from './onboarding-field-validation';
import { isQuickReplyAllowedForState } from './onboarding-restore';
import { isInternalQuickReplyToken } from './onboarding-user-message';

export type RegistrationAvailabilityResponse =
  | { ok: true; available: boolean; lookupSupported: boolean }
  | { ok: false; code: string };

export async function fetchOnboardingRegistrationAvailability(
  kind: RegistrationAvailabilityKind,
  value: string,
  sessionToken?: string | number
): Promise<RegistrationAvailabilityResponse> {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (sessionToken !== undefined && sessionToken !== '') {
    headers['X-Onboarding-Session'] = String(sessionToken);
  }
  const res = await fetch('/api/onboarding/check-availability', {
    method: 'POST',
    headers,
    body: JSON.stringify({ kind, value }),
  });
  const data = (await res.json()) as RegistrationAvailabilityResponse;
  return data;
}

/** Apply format + availability stamps before posting a chat turn. */
export async function onboardingStateAfterRegistrationCheck(
  state: OnboardingState,
  outbound: string,
  sessionToken: string | number
): Promise<{ state: OnboardingState; block?: string }> {
  if (state.phase === 'account_email') {
    if (
      isOwnerEmailMyAccountIntent(outbound, state.chatLanguage) ||
      isOwnerEmailDifferentIntent(outbound, state.chatLanguage)
    ) {
      return { state };
    }
    if (isInternalQuickReplyToken(outbound) && !isQuickReplyAllowedForState(outbound, state)) {
      return { state, block: 'stale_quick_reply' };
    }
    const parsed = parseEmailInput(outbound);
    if (!parsed.ok) return { state };
    const res = await fetchOnboardingRegistrationAvailability('email', parsed.value, sessionToken);
    if (!res.ok) {
      if (res.code === 'rate_limited') {
        return { state, block: 'Too many checks — wait a few minutes and try again.' };
      }
      if (res.code === 'invalid_format') {
        return { state, block: 'invalid_format' };
      }
      return { state, block: 'Could not verify that email right now. Try again shortly.' };
    }
    return {
      state: {
        ...state,
        ownerEmailRegistration: ownerEmailRegistrationStamp(parsed.value, res.available),
        pendingOwnerEmail: res.available ? undefined : parsed.value,
        ...(res.available ? { ownerEmailUseExistingAccount: false } : {}),
      },
    };
  }

  if (state.phase === 'contact') {
    if (parseEmailInput(outbound).ok) return { state };
    const parsed = parseSaPhoneInput(outbound);
    if (!parsed.ok) return { state };
    const res = await fetchOnboardingRegistrationAvailability('phone', parsed.value, sessionToken);
    if (!res.ok) {
      if (res.code === 'invalid_format') return { state, block: 'invalid_format' };
      return { state };
    }
    return {
      state: {
        ...state,
        contactPhoneRegistration: contactPhoneRegistrationStamp(parsed.value, res.lookupSupported),
      },
    };
  }

  return { state };
}