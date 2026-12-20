import { canonicalizeOnboardingOption } from '@/lib/i18n/onboarding-option-copy';
import {
  ADDRESS_SKIP_OPTION,
  ONLINE_ONLY_ADDRESS_OPTION,
} from './onboarding-address';
import { normalizeOnboardingQuickReply } from './onboarding-options';
import {
  PRODUCTS_ADD_ANOTHER_OPTION,
  PRODUCTS_ADD_LATER_OPTION,
  PRODUCTS_USE_DRAFT_DESCRIPTION_OPTION,
} from './onboarding-products';
import { PAGE_CONTENT_SKIP, PAGE_CONTENT_WRITE } from './onboarding-page-content';
import { CONTEXT_SKIP } from './onboarding-context';
import { SOCIAL_SKIP_OPTION } from './onboarding-option-lists';
import type { OnboardingPhase } from './types';

const INTERNAL_TOKEN = /^__[\w]+__$/;

/** Normalize taps and typed replies to internal tokens or English canonical option labels. */
export function resolveOnboardingIntentText(
  raw: string,
  phase: OnboardingPhase,
  chatLanguage?: string
): string {
  const trimmed = raw.trim();
  if (!trimmed) return '';

  if (INTERNAL_TOKEN.test(trimmed)) return trimmed;

  const normalized = normalizeOnboardingQuickReply(trimmed, phase, chatLanguage);
  if (INTERNAL_TOKEN.test(normalized)) return normalized;
  if (normalized === 'skip' && (phase === 'logo' || phase === 'social')) return normalized;

  return canonicalizeOnboardingOption(trimmed, chatLanguage);
}

export function isOnboardingSkipIntent(text: string, chatLanguage?: string): boolean {
  const trimmed = text.trim();
  if (!trimmed) return false;
  if (
    trimmed === '__contact_skip__' ||
    trimmed === '__skip_optional__' ||
    trimmed === '__branding_skip__' ||
    trimmed === '__feature_skip__' ||
    trimmed === 'skip'
  ) {
    return true;
  }
  const canonical = resolveOnboardingIntentText(trimmed, 'business_context', chatLanguage);
  if (
    canonical === CONTEXT_SKIP ||
    canonical === ADDRESS_SKIP_OPTION ||
    canonical === SOCIAL_SKIP_OPTION ||
    canonical === PAGE_CONTENT_SKIP ||
    canonical === 'Skip logo for now' ||
    canonical === 'Skip banner for now'
  ) {
    return true;
  }
  return /^\s*skip\b/i.test(trimmed);
}

export function isAddLaterIntent(text: string, chatLanguage?: string): boolean {
  const resolved = resolveOnboardingIntentText(text, 'products', chatLanguage);
  return resolved === '__products_later__' || resolved === PRODUCTS_ADD_LATER_OPTION;
}

export function isAddAnotherProductIntent(text: string, chatLanguage?: string): boolean {
  const resolved = resolveOnboardingIntentText(text, 'products', chatLanguage);
  return resolved === '__products_another__' || resolved === PRODUCTS_ADD_ANOTHER_OPTION;
}

export function isUseDraftDescriptionIntent(text: string, chatLanguage?: string): boolean {
  const resolved = resolveOnboardingIntentText(text, 'products', chatLanguage);
  return (
    resolved === '__products_use_draft__' || resolved === PRODUCTS_USE_DRAFT_DESCRIPTION_OPTION
  );
}

export function isPageContentWriteIntent(text: string, chatLanguage?: string): boolean {
  const resolved = resolveOnboardingIntentText(text, 'page_content', chatLanguage);
  return resolved === PAGE_CONTENT_WRITE;
}

export function isPageContentSkipIntent(text: string, chatLanguage?: string): boolean {
  if (isOnboardingSkipIntent(text, chatLanguage)) return true;
  const resolved = resolveOnboardingIntentText(text, 'page_content', chatLanguage);
  return resolved === PAGE_CONTENT_SKIP;
}

export function isOnlineOnlyAddressIntent(text: string, chatLanguage?: string): boolean {
  const resolved = resolveOnboardingIntentText(text, 'address', chatLanguage);
  return resolved === ONLINE_ONLY_ADDRESS_OPTION || /online only/i.test(text.trim());
}

export function isAddressSkipIntent(text: string, chatLanguage?: string): boolean {
  const resolved = resolveOnboardingIntentText(text, 'address', chatLanguage);
  return resolved === ADDRESS_SKIP_OPTION || isOnboardingSkipIntent(text, chatLanguage);
}

export function isContactSkipIntent(text: string, chatLanguage?: string): boolean {
  const resolved = resolveOnboardingIntentText(text, 'contact', chatLanguage);
  return resolved === '__contact_skip__' || resolved === 'Skip' || isOnboardingSkipIntent(text, chatLanguage);
}