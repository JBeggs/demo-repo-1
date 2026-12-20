import type { OnboardingPhase } from './types';
import { normalizeOnboardingQuickReply } from './onboarding-options';
import { localizeOnboardingOption } from '@/lib/i18n/onboarding-option-copy';
import {
  ADDRESS_SKIP_OPTION,
  ONLINE_ONLY_ADDRESS_OPTION,
} from './onboarding-address';
import {
  PRODUCTS_ADD_ANOTHER_OPTION,
  PRODUCTS_ADD_LATER_OPTION,
  PRODUCTS_USE_DRAFT_DESCRIPTION_OPTION,
} from './onboarding-products';
import {
  applyBrandColorsFromMessage,
  formatBrandColorsChatLabel,
  BRAND_COLORS_CONTINUE,
  BRAND_COLORS_UNDO,
  LAYOUT_CONTINUE,
  LAYOUT_UNDO,
} from './brand-colors-protocol';
import { uiString } from '@/lib/i18n/onboarding-ui';
import {
  LOGO_NOTES_BUSINESS_NAME_TOKEN,
  LOGO_NOTES_SKIP_TOKEN,
  REGEN_LOGO_TOKEN,
} from './onboarding-logo-generation-turn';
import { isDataImageUrl } from './onboarding-image-attachments';
import {
  imageUploadChatLabel,
  isOnboardingImageUploadToken,
  ONBOARDING_BANNER_IMAGE_TOKEN,
  ONBOARDING_LOGO_IMAGE_TOKEN,
  ONBOARDING_PRODUCT_IMAGE_TOKEN,
  ONBOARDING_USE_BANNER_TOKEN,
  ONBOARDING_USE_LOGO_TOKEN,
} from './onboarding-image-upload-turn';
import { ONBOARDING_CHANGE_PLAN_TOKEN } from './onboarding-plan-selection';
import {
  OWNER_EMAIL_DIFFERENT_TOKEN,
  OWNER_EMAIL_MY_ACCOUNT_TOKEN,
} from './onboarding-registration-tokens';
import {
  BANNER_NOTES_SKIP_TOKEN,
  BANNER_NOTES_USE_SUGGESTION_TOKEN,
  REGEN_BANNER_TOKEN,
} from './onboarding-banner-generation-turn';

/** Internal quick-reply tokens must never appear in user-visible chat. */
export const INTERNAL_QUICK_REPLY_TOKEN_RE = /^__[\w]+__$/;

export const INTERNAL_QUICK_REPLY_TOKENS = [
  '__gen_logo__',
  '__gen_banner__',
  '__upload_logo__',
  '__upload_banner__',
  '__branding_skip__',
  '__use_owner_email__',
  '__contact_skip__',
  '__social_facebook__',
  '__social_instagram__',
  '__products_later__',
  '__products_another__',
  '__products_use_draft__',
  '__skip_optional__',
  '__online_only__',
  '__skip_field__',
  '__pay_yoco__',
  '__pay_payfast__',
  '__pay_both__',
  '__pay_later__',
  '__feature_yes__',
  '__feature_no__',
  '__feature_skip__',
  LOGO_NOTES_SKIP_TOKEN,
  LOGO_NOTES_BUSINESS_NAME_TOKEN,
  REGEN_LOGO_TOKEN,
  ONBOARDING_LOGO_IMAGE_TOKEN,
  ONBOARDING_BANNER_IMAGE_TOKEN,
  ONBOARDING_PRODUCT_IMAGE_TOKEN,
  ONBOARDING_USE_LOGO_TOKEN,
  ONBOARDING_USE_BANNER_TOKEN,
] as const;

const OUTBOUND_LABELS: Record<string, string> = {
  __gen_logo__: 'Generate logo with AI',
  [REGEN_LOGO_TOKEN]: 'Regenerate logo options',
  [LOGO_NOTES_SKIP_TOKEN]: 'Skip, surprise me',
  [LOGO_NOTES_BUSINESS_NAME_TOKEN]: 'Just use my business name',
  __gen_banner__: 'Generate banner with AI',
  __upload_logo__: 'Upload my logo',
  __upload_banner__: 'Upload my banner',
  [ONBOARDING_USE_LOGO_TOKEN]: 'Use this logo',
  [ONBOARDING_USE_BANNER_TOKEN]: 'Use this banner',
  __branding_skip__: 'Skip',
  __use_owner_email__: 'Use owner email',
  __contact_skip__: 'Skip',
  __social_facebook__: 'Add Facebook link',
  __social_instagram__: 'Add Instagram link',
  __products_later__: 'Done adding products',
  __products_another__: PRODUCTS_ADD_ANOTHER_OPTION,
  __products_use_draft__: PRODUCTS_USE_DRAFT_DESCRIPTION_OPTION,
  __skip_optional__: 'Skip',
  __online_only__: ONLINE_ONLY_ADDRESS_OPTION,
  __skip_field__: ADDRESS_SKIP_OPTION,
  __pay_yoco__: 'Yoco',
  __pay_payfast__: 'PayFast',
  __pay_both__: 'Both Yoco and PayFast',
  __pay_later__: 'Decide later',
  __feature_yes__: 'Yes',
  __feature_no__: 'No',
  __feature_skip__: 'Skip',
  [ONBOARDING_CHANGE_PLAN_TOKEN]: 'Change plan',
  [BANNER_NOTES_USE_SUGGESTION_TOKEN]: 'Use suggested brief',
  [BANNER_NOTES_SKIP_TOKEN]: 'Use suggestion only',
  [REGEN_BANNER_TOKEN]: 'Regenerate banner options',
  [OWNER_EMAIL_MY_ACCOUNT_TOKEN]: 'Use my existing account',
  [OWNER_EMAIL_DIFFERENT_TOKEN]: 'Use a different email',
  skip: 'Skip',
  [ONBOARDING_LOGO_IMAGE_TOKEN]: 'Logo uploaded',
  [ONBOARDING_BANNER_IMAGE_TOKEN]: 'Banner uploaded',
  [ONBOARDING_PRODUCT_IMAGE_TOKEN]: 'Product photo uploaded',
};

export function isInternalQuickReplyToken(text: string): boolean {
  return INTERNAL_QUICK_REPLY_TOKEN_RE.test(text.trim());
}

/** Map internal token → localized friendly label (defaults to English canonical). */
export function displayInternalQuickReplyToken(
  token: string,
  chatLanguage?: string
): string {
  const key = token.trim();
  if (key === '__products_later__') {
    return uiString(chatLanguage, 'productsDoneAdding');
  }
  const english = OUTBOUND_LABELS[key];
  if (!english) return key;
  return localizeOnboardingOption(english, chatLanguage);
}

/** Text shown in the user chat bubble (never internal quick-reply tokens). */
export function userMessageDisplayText(
  raw: string,
  phase: OnboardingPhase,
  chatLanguage?: string
): string {
  const trimmed = raw.trim();
  if (!trimmed) return trimmed;

  if (trimmed === BRAND_COLORS_UNDO) {
    return uiString(chatLanguage, 'undoColours');
  }
  if (trimmed === BRAND_COLORS_CONTINUE) {
    return uiString(chatLanguage, 'continueToLogo');
  }
  if (trimmed === LAYOUT_UNDO) {
    return uiString(chatLanguage, 'undoLayout');
  }
  if (trimmed === LAYOUT_CONTINUE) {
    return uiString(chatLanguage, 'continueToPages');
  }

  if (
    phase === 'brand_colors' ||
    /^brand_colors:apply:/i.test(trimmed) ||
    /^palette:/i.test(trimmed)
  ) {
    const colorPatch = applyBrandColorsFromMessage(trimmed, {
      phase: 'brand_colors',
      products: [],
    });
    if (colorPatch?.brandColor) {
      return formatBrandColorsChatLabel(
        colorPatch.brandColor,
        colorPatch.secondaryColor || '#818CF8',
        colorPatch.selectedPaletteId
      );
    }
  }

  if (/^layout:[a-z]+/i.test(trimmed)) {
    const id = trimmed.match(/^layout:([a-z]+)/i)?.[1];
    return id
      ? `${uiString(chatLanguage, 'layoutChosen')}: ${id}`
      : uiString(chatLanguage, 'useThisLayout');
  }

  if (isInternalQuickReplyToken(trimmed)) {
    return displayInternalQuickReplyToken(trimmed, chatLanguage);
  }

  const normalized = normalizeOnboardingQuickReply(trimmed, phase, chatLanguage);
  if (normalized && isInternalQuickReplyToken(normalized)) {
    return displayInternalQuickReplyToken(normalized, chatLanguage);
  }

  if (normalized && normalized !== trimmed && !isInternalQuickReplyToken(normalized)) {
    return trimmed;
  }

  const english = OUTBOUND_LABELS[trimmed] ?? OUTBOUND_LABELS[normalized];
  if (english) return localizeOnboardingOption(english, chatLanguage);

  return localizeOnboardingOption(trimmed, chatLanguage);
}

/** Render-time guard for stored/restored user messages. */
export function displayUserChatContent(
  raw: string,
  chatLanguage?: string,
  phase: OnboardingPhase = 'language'
): string {
  if (!raw) return raw;
  const trimmed = raw.trim();
  if (trimmed === ONBOARDING_LOGO_IMAGE_TOKEN) {
    return imageUploadChatLabel(chatLanguage, 'logo');
  }
  if (trimmed === ONBOARDING_BANNER_IMAGE_TOKEN) {
    return imageUploadChatLabel(chatLanguage, 'banner');
  }
  if (trimmed === ONBOARDING_PRODUCT_IMAGE_TOKEN) {
    return imageUploadChatLabel(chatLanguage, 'product');
  }
  if (isDataImageUrl(trimmed)) {
    return imageUploadChatLabel(chatLanguage, 'logo');
  }
  if (isOnboardingImageUploadToken(trimmed)) {
    return displayInternalQuickReplyToken(trimmed, chatLanguage);
  }
  if (isInternalQuickReplyToken(trimmed)) {
    return displayInternalQuickReplyToken(raw, chatLanguage);
  }
  return userMessageDisplayText(raw, phase, chatLanguage);
}

export function logoAllowanceExceededMessage(params: {
  kind: 'logo' | 'banner';
  monthlyUsed: number;
  monthlyLimit: number;
}): string {
  const { kind, monthlyUsed, monthlyLimit } = params;
  return (
    `You've used ${monthlyUsed} of ${monthlyLimit} AI edits this month. ` +
    `Generating a ${kind} uses one AI edit. Upload your own ${kind} or skip — you can continue on the Free plan.`
  );
}