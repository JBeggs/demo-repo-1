import type { OnboardingState } from './types';
import { isOwnerEmailContactLabel } from './onboarding-quick-reply-policy';

/** Visitor contact is phone-only (no customer email on file). */
export function contactIsPhoneOnly(state: OnboardingState): boolean {
  if (state.contactStepSkipped) return false;
  const hasPhone = Boolean(state.contactPhone?.trim());
  const hasEmail = Boolean(state.contactEmail?.trim());
  return hasPhone && !hasEmail;
}

export function isContactComplete(state: OnboardingState): boolean {
  if (state.contactStepSkipped) return true;
  const hasEmail = Boolean(state.contactEmail?.trim());
  const hasPhone = Boolean(state.contactPhone?.trim());
  if (hasPhone) return true;
  if (hasEmail && state.contactPhoneSkipped) return true;
  return false;
}

export function isUseOwnerEmailContactIntent(text: string, ownerEmail?: string): boolean {
  if (!ownerEmail) return false;
  if (isOwnerEmailContactLabel(text, ownerEmail)) return true;
  return /^use owner email/i.test(text.trim());
}

import { canonicalizeOnboardingOption } from '@/lib/i18n/onboarding-option-copy';
import { normalizeOnboardingQuickReply } from './onboarding-options';

export function isContactSkipIntent(text: string, chatLanguage?: string): boolean {
  const trimmed = text.trim();
  const normalized = normalizeOnboardingQuickReply(trimmed, 'contact', chatLanguage);
  if (normalized === '__contact_skip__') return true;
  const canonical = canonicalizeOnboardingOption(trimmed, chatLanguage);
  return canonical === 'Skip' || /^\s*skip\b/i.test(trimmed);
}