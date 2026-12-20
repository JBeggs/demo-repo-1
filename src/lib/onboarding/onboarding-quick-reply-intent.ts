import type { OnboardingPhase, OnboardingState } from './types';
import { ADDRESS_SKIP_OPTION, ONLINE_ONLY_ADDRESS_OPTION } from './onboarding-address';
import {
  parseEmailInput,
  parseHttpUrlInput,
  parseSaPhoneInput,
} from './onboarding-field-validation';
import {
  resolveOnboardingIntentText,
  isOnboardingSkipIntent,
  isOnlineOnlyAddressIntent,
  isAddressSkipIntent,
  isContactSkipIntent,
} from './onboarding-intent-resolve';
import {
  PRODUCTS_ADD_ANOTHER_OPTION,
  PRODUCTS_ADD_LATER_OPTION,
  PRODUCTS_USE_DRAFT_DESCRIPTION_OPTION,
} from './onboarding-products';
import { PAGE_CONTENT_WRITE, PAGE_CONTENT_SKIP } from './onboarding-page-content';
import { SOCIAL_SKIP_OPTION } from './onboarding-option-lists';
import {
  LOGO_NOTES_BUSINESS_NAME_TOKEN,
  LOGO_NOTES_SKIP_TOKEN,
  REGEN_LOGO_TOKEN,
} from './onboarding-logo-generation-turn';
import {
  BANNER_NOTES_SKIP_TOKEN,
  BANNER_NOTES_USE_SUGGESTION_TOKEN,
  REGEN_BANNER_TOKEN,
} from './onboarding-banner-generation-turn';
import { uiString } from '@/lib/i18n/onboarding-ui';
import {
  isOwnerEmailDifferentIntent,
  isOwnerEmailMyAccountIntent,
} from './onboarding-registration-tokens';
import {
  ONBOARDING_USE_BANNER_TOKEN,
  ONBOARDING_USE_LOGO_TOKEN,
} from './onboarding-image-upload-turn';

export const EXAMPLE_OWNER_EMAIL = 'hello@myshop.co.za';

const EMAIL_INTENT_PHRASES = [
  'use a gmail i check daily',
  'use gmail',
  'my own email',
  'different email',
  'type my email',
  'i will type my email',
] as const;

export type QuickReplyIntent =
  | { kind: 'value'; value: string }
  | {
      kind: 'ask_typed';
      reason: 'email' | 'company' | 'business' | 'hex' | 'logo' | 'generic' | 'social';
    }
  | {
      kind: 'invalid';
      reason: 'email' | 'phone' | 'url';
    }
  | { kind: 'example_email' };

function norm(s: string): string {
  return s.trim().toLowerCase();
}

export { extractEmail } from './onboarding-field-validation';

export function isExampleOwnerEmail(email: string): boolean {
  return norm(email) === norm(EXAMPLE_OWNER_EMAIL);
}

/** Classify a quick-reply label before treating it as a field value. */
export function interpretQuickReply(
  label: string,
  phase: OnboardingPhase,
  state: OnboardingState
): QuickReplyIntent {
  const lang = state.chatLanguage;
  const t = resolveOnboardingIntentText(label, phase, lang);
  const lower = norm(t);

  if (phase === 'account_email') {
    if (isOwnerEmailMyAccountIntent(label, lang) || isOwnerEmailDifferentIntent(label, lang)) {
      return { kind: 'value', value: label.trim() };
    }
    if (EMAIL_INTENT_PHRASES.some((p) => lower === p || lower.includes(p))) {
      return { kind: 'ask_typed', reason: 'email' };
    }
    if (lower === norm(EXAMPLE_OWNER_EMAIL)) {
      return { kind: 'example_email' };
    }
    const parsed = parseEmailInput(label.trim());
    if (parsed.ok && isExampleOwnerEmail(parsed.value)) {
      return { kind: 'example_email' };
    }
    if (parsed.ok) return { kind: 'value', value: parsed.value };
    if (label.trim().length > 0) return { kind: 'invalid', reason: 'email' };
    return { kind: 'ask_typed', reason: 'email' };
  }

  if (phase === 'company_name') {
    if (!t || /^type my (own )?name$/i.test(t) || /^type my company name$/i.test(t)) {
      return { kind: 'ask_typed', reason: 'company' };
    }
    return { kind: 'value', value: label.trim() };
  }

  if (phase === 'address') {
    if (isOnlineOnlyAddressIntent(label, lang) || t === ONLINE_ONLY_ADDRESS_OPTION) {
      return { kind: 'value', value: '__online_only__' };
    }
    const field = state.addressCollectField;
    if (
      (isAddressSkipIntent(label, lang) || t === ADDRESS_SKIP_OPTION) &&
      (field === 'suburb' || field === 'postal')
    ) {
      return { kind: 'value', value: '__skip_field__' };
    }
    return { kind: 'value', value: label.trim() };
  }

  if (phase === 'what_you_sell') {
    if (t === 'Other (type yours)') {
      return { kind: 'ask_typed', reason: 'business' };
    }
    return { kind: 'value', value: t };
  }

  if (phase === 'contact') {
    if (/^use owner email/i.test(t) || t === '__use_owner_email__') {
      return { kind: 'value', value: '__use_owner_email__' };
    }
    if (isContactSkipIntent(label, lang) || t === '__contact_skip__') {
      return { kind: 'value', value: '__contact_skip__' };
    }
    if (/^(email|phone|both|imeyili|ifoni)(\s*[,/&]|\s+and\s+)(email|phone|both|imeyili|ifoni)?$/i.test(t)) {
      return { kind: 'value', value: '__contact_email_and_phone__' };
    }
    const contactEmail = parseEmailInput(label.trim());
    if (contactEmail.ok && isExampleOwnerEmail(contactEmail.value)) {
      return { kind: 'ask_typed', reason: 'email' };
    }
    if (contactEmail.ok) return { kind: 'value', value: contactEmail.value };
    const phone = parseSaPhoneInput(label.trim());
    if (phone.ok) return { kind: 'value', value: phone.value };
    if (label.trim().length > 0) {
      return { kind: 'invalid', reason: label.includes('@') ? 'email' : 'phone' };
    }
    return { kind: 'value', value: label.trim() };
  }

  if (phase === 'social') {
    if (isOnboardingSkipIntent(label, lang) || t === SOCIAL_SKIP_OPTION || t === 'skip') {
      return { kind: 'value', value: 'skip' };
    }
    if (/facebook/i.test(t) || t === '__social_facebook__') {
      return { kind: 'ask_typed', reason: 'social' };
    }
    if (/instagram/i.test(t) || t === '__social_instagram__') {
      return { kind: 'ask_typed', reason: 'social' };
    }
    if (label.trim().length > 0) {
      const url = parseHttpUrlInput(label.trim());
      if (url.ok) return { kind: 'value', value: url.value };
      return { kind: 'invalid', reason: 'url' };
    }
    return { kind: 'value', value: label.trim() };
  }

  if (phase === 'brand_colors') {
    if (t === 'Custom (type hex)') {
      return { kind: 'ask_typed', reason: 'hex' };
    }
    return { kind: 'value', value: t };
  }

  if (phase === 'logo') {
    if (t === '__gen_logo__' || t === 'Generate logo with AI') {
      return { kind: 'value', value: '__gen_logo__' };
    }
    if (t === REGEN_LOGO_TOKEN) {
      return { kind: 'value', value: REGEN_LOGO_TOKEN };
    }
    if (
      t === LOGO_NOTES_SKIP_TOKEN ||
      t === 'Skip, surprise me' ||
      (state.brandingStep === 'logo_describe' && isOnboardingSkipIntent(label, lang))
    ) {
      return { kind: 'value', value: LOGO_NOTES_SKIP_TOKEN };
    }
    if (t === LOGO_NOTES_BUSINESS_NAME_TOKEN || t === 'Just use my business name') {
      return { kind: 'value', value: LOGO_NOTES_BUSINESS_NAME_TOKEN };
    }
    if (t === '__gen_banner__' || t === 'Generate banner with AI') {
      return { kind: 'value', value: '__gen_banner__' };
    }
    if (t === REGEN_BANNER_TOKEN) {
      return { kind: 'value', value: REGEN_BANNER_TOKEN };
    }
    if (
      t === BANNER_NOTES_USE_SUGGESTION_TOKEN ||
      t === uiString(lang, 'bannerDescribeUseSuggestionOption')
    ) {
      return { kind: 'value', value: BANNER_NOTES_USE_SUGGESTION_TOKEN };
    }
    if (
      t === BANNER_NOTES_SKIP_TOKEN ||
      t === uiString(lang, 'bannerDescribeSkipOption') ||
      (state.brandingStep === 'banner_describe' && isOnboardingSkipIntent(label, lang))
    ) {
      return { kind: 'value', value: BANNER_NOTES_SKIP_TOKEN };
    }
    if (t === ONBOARDING_USE_LOGO_TOKEN || t === 'Use this logo') {
      return { kind: 'value', value: ONBOARDING_USE_LOGO_TOKEN };
    }
    if (t === ONBOARDING_USE_BANNER_TOKEN || t === 'Use this banner') {
      return { kind: 'value', value: ONBOARDING_USE_BANNER_TOKEN };
    }
    if (t === '__upload_logo__' || t === 'Upload my logo') {
      return { kind: 'value', value: '__upload_logo__' };
    }
    if (t === '__upload_banner__' || t === 'Upload my banner') {
      return { kind: 'value', value: '__upload_banner__' };
    }
    if (
      t === '__branding_skip__' ||
      t === 'skip' ||
      t === 'Skip logo for now' ||
      t === 'Skip banner for now' ||
      isOnboardingSkipIntent(label, lang)
    ) {
      return { kind: 'value', value: '__branding_skip__' };
    }
    return { kind: 'value', value: label.trim() };
  }

  if (phase === 'products') {
    if (t === '__products_later__' || t === PRODUCTS_ADD_LATER_OPTION) {
      return { kind: 'value', value: '__products_later__' };
    }
    if (t === '__products_another__' || t === PRODUCTS_ADD_ANOTHER_OPTION) {
      return { kind: 'value', value: '__products_another__' };
    }
    if (t === '__products_use_draft__' || t === PRODUCTS_USE_DRAFT_DESCRIPTION_OPTION) {
      return { kind: 'value', value: '__products_use_draft__' };
    }
    if (isOnboardingSkipIntent(label, lang) || t === '__skip_optional__') {
      return { kind: 'value', value: '__skip_optional__' };
    }
    return { kind: 'value', value: label.trim() };
  }

  if (phase === 'page_content') {
    if (t === PAGE_CONTENT_WRITE) {
      return { kind: 'value', value: PAGE_CONTENT_WRITE };
    }
    if (t === PAGE_CONTENT_SKIP || isOnboardingSkipIntent(label, lang)) {
      return { kind: 'value', value: PAGE_CONTENT_SKIP };
    }
    return { kind: 'value', value: label.trim() };
  }

  return { kind: 'value', value: t || label.trim() };
}