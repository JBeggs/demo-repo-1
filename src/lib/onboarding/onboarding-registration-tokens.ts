import { uiString } from '@/lib/i18n/onboarding-ui';
import type { OnboardingState } from './types';

/** Chat bubble label for {@link OWNER_EMAIL_MY_ACCOUNT_TOKEN} (must match onboarding-user-message OUTBOUND_LABELS). */
const OWNER_EMAIL_MY_ACCOUNT_CHAT_LABEL = 'Use my existing account';
const OWNER_EMAIL_DIFFERENT_CHAT_LABEL = 'Use a different email';

export const OWNER_EMAIL_MY_ACCOUNT_TOKEN = '__owner_email_use_existing__';
export const OWNER_EMAIL_DIFFERENT_TOKEN = '__owner_email_use_different__';

export function ownerEmailTakenQuickReplyLabels(language: string | undefined): string[] {
  return [
    uiString(language, 'ownerEmailMyAccount'),
    uiString(language, 'ownerEmailUseDifferent'),
  ];
}

export function isOwnerEmailMyAccountIntent(text: string, lang?: string): boolean {
  const t = text.trim();
  if (t === OWNER_EMAIL_MY_ACCOUNT_TOKEN) return true;
  if (t === uiString(lang, 'ownerEmailMyAccount')) return true;
  return t === OWNER_EMAIL_MY_ACCOUNT_CHAT_LABEL;
}

export function isOwnerEmailDifferentIntent(text: string, lang?: string): boolean {
  const t = text.trim();
  if (t === OWNER_EMAIL_DIFFERENT_TOKEN) return true;
  if (t === uiString(lang, 'ownerEmailUseDifferent')) return true;
  return t === OWNER_EMAIL_DIFFERENT_CHAT_LABEL;
}

export function ownerEmailRegistrationStamp(
  email: string,
  available: boolean
): NonNullable<OnboardingState['ownerEmailRegistration']> {
  return { email, available, checkedAt: Date.now() };
}

export function contactPhoneRegistrationStamp(
  phone: string,
  lookupSupported: boolean
): NonNullable<OnboardingState['contactPhoneRegistration']> {
  return { phone, available: true, checkedAt: Date.now(), lookupSupported };
}