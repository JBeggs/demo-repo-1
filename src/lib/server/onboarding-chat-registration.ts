import type { ChatMessage, OnboardingState } from '@/lib/onboarding/types';
import { interpretQuickReply } from '@/lib/onboarding/onboarding-quick-reply-intent';
import { parseEmailInput } from '@/lib/onboarding/onboarding-field-validation';
import {
  isOwnerEmailDifferentIntent,
  isOwnerEmailMyAccountIntent,
  OWNER_EMAIL_DIFFERENT_TOKEN,
  OWNER_EMAIL_MY_ACCOUNT_TOKEN,
} from '@/lib/onboarding/onboarding-registration-tokens';
import { checkOnboardingRegistrationAvailability } from './onboarding-registration-check';

/** Server-side availability stamp before scripted email step (client should pre-check too). */
export async function applyOwnerEmailRegistrationPreflight(
  request: Request,
  messages: ChatMessage[],
  state: OnboardingState
): Promise<OnboardingState> {
  if (state.phase !== 'account_email') return state;
  const lastUser = [...messages].reverse().find((m) => m.role === 'user');
  if (!lastUser?.content?.trim()) return state;

  const raw = lastUser.content.trim();
  if (
    isOwnerEmailMyAccountIntent(raw, state.chatLanguage) ||
    isOwnerEmailDifferentIntent(raw, state.chatLanguage) ||
    raw === OWNER_EMAIL_MY_ACCOUNT_TOKEN ||
    raw === OWNER_EMAIL_DIFFERENT_TOKEN
  ) {
    return state;
  }

  const intent = interpretQuickReply(raw, 'account_email', state);
  if (intent.kind !== 'value') return state;
  const parsed = parseEmailInput(intent.value);
  if (!parsed.ok) return state;

  const stamp = state.ownerEmailRegistration;
  if (
    stamp?.email === parsed.value &&
    stamp.checkedAt &&
    Date.now() - stamp.checkedAt < 10 * 60 * 1000
  ) {
    return state;
  }

  try {
    const result = await checkOnboardingRegistrationAvailability(request, 'email', parsed.value);
    return {
      ...state,
      ownerEmailRegistration: {
        email: parsed.value,
        available: result.available,
        checkedAt: Date.now(),
      },
      ...(result.available
        ? { pendingOwnerEmail: undefined, ownerEmailUseExistingAccount: false }
        : { pendingOwnerEmail: parsed.value }),
    };
  } catch {
    return state;
  }
}