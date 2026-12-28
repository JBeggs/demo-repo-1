import type { OnboardingPhase, OnboardingState } from './types';
import {
  onboardingBannerAlreadySaved,
  onboardingLogoAlreadySaved,
} from './onboarding-image-upload-turn';
import { LANGUAGE_OPTIONS } from '@/lib/i18n/onboarding-languages';
import { languageQuickReplyLabels } from './opening-turn';
import { uiString } from '@/lib/i18n/onboarding-ui';
import {
  ADDRESS_SKIP_OPTION,
  ONLINE_ONLY_ADDRESS_OPTION,
} from './onboarding-address';
import { ownerEmailContactLabel } from './onboarding-quick-reply-policy';
import {
  PRODUCTS_ADD_ANOTHER_OPTION,
  PRODUCTS_ADD_LATER_OPTION,
  PRODUCTS_USE_DRAFT_DESCRIPTION_OPTION,
} from './onboarding-products';
import { PAGE_CONTENT_SKIP } from './onboarding-page-content';
import { socialConfirmEditLabel, socialConfirmYesLabel } from './social-auth-tokens';
import {
  BRAND_COLOR_OPTIONS,
  BUSINESS_TYPE_OPTIONS,
  LAYOUT_OPTIONS,
  PAYMENT_PROVIDER_OPTIONS,
  REVIEW_OPTIONS,
  SITE_FEATURE_OPTIONS,
  SOCIAL_FACEBOOK_INTENT,
  SOCIAL_INSTAGRAM_INTENT,
  SOCIAL_SKIP_OPTION,
} from './onboarding-option-lists';
import {
  canonicalizeOnboardingOption,
  localizeOnboardingOption,
  localizeOnboardingOptions,
} from '@/lib/i18n/onboarding-option-copy';
import {
  logoDescribeQuickReplyLabels,
  LOGO_NOTES_BUSINESS_NAME_TOKEN,
  LOGO_NOTES_SKIP_TOKEN,
  REGEN_LOGO_TOKEN,
} from '@/lib/onboarding/onboarding-logo-generation-turn';
import {
  bannerDescribeQuickReplyLabels,
  BANNER_NOTES_SKIP_TOKEN,
  BANNER_NOTES_USE_SUGGESTION_TOKEN,
  REGEN_BANNER_TOKEN,
} from '@/lib/onboarding/onboarding-banner-generation-turn';
import {
  ONBOARDING_USE_BANNER_TOKEN,
  ONBOARDING_USE_LOGO_TOKEN,
} from '@/lib/onboarding/onboarding-image-upload-turn';
export {
  NEWS_MAGAZINE_BUSINESS_TYPE,
  BUSINESS_TYPE_OPTIONS,
  BRAND_COLOR_OPTIONS,
  LAYOUT_OPTIONS,
  SITE_FEATURE_OPTIONS,
  PAYMENT_PROVIDER_OPTIONS,
  SOCIAL_SKIP_OPTION,
  SOCIAL_FACEBOOK_INTENT,
  SOCIAL_INSTAGRAM_INTENT,
  REVIEW_OPTIONS,
} from './onboarding-option-lists';

/** Shown only in the quick-options chrome — never in assistant bubbles. */
export const OPTIONS_HINT_EN = 'Tap an option or type below';

function optionsHint(state: OnboardingState): string {
  return uiString(state.chatLanguage, 'quickOptionsHint');
}

/** Hide “tap an option” on single free-text steps; keep multi-choice hints. */
function phaseQuickOptionsHint(state: OnboardingState, options: string[]): string {
  if (options.length === 0) return '';
  if (state.phase === 'feature_consent') {
    return uiString(state.chatLanguage, 'featureConsentHint');
  }
  if (options.length > 1) return optionsHint(state);
  return '';
}

export type PhaseOptions = {
  hint: string;
  options: string[];
  variant: 'chips' | 'cards';
};

export function onboardingOptionsForPhase(
  phase: OnboardingPhase,
  state: OnboardingState
): PhaseOptions {
  switch (phase) {
    case 'language':
      return {
        hint: phaseQuickOptionsHint(state, languageQuickReplyLabels()),
        options: languageQuickReplyLabels(),
        variant: 'chips',
      };
    case 'account_email':
      return {
        hint: '',
        options: [],
        variant: 'chips',
      };
    case 'social_confirm':
      return {
        hint: '',
        options: [socialConfirmYesLabel(state.chatLanguage), socialConfirmEditLabel(state.chatLanguage)],
        variant: 'chips',
      };
    case 'account_password':
      return {
        hint: uiString(state.chatLanguage, 'accountPasswordFieldHint'),
        options: [],
        variant: 'chips',
      };
    case 'company_name':
      return {
        hint: '',
        options: [],
        variant: 'chips',
      };
    case 'what_you_sell':
      return {
        hint: phaseQuickOptionsHint(
          state,
          localizeOnboardingOptions([...BUSINESS_TYPE_OPTIONS], state.chatLanguage)
        ),
        options: localizeOnboardingOptions([...BUSINESS_TYPE_OPTIONS], state.chatLanguage),
        variant: 'cards',
      };
    case 'business_context': {
      const options = localizeOnboardingOptions(['Skip'], state.chatLanguage);
      return {
        hint: phaseQuickOptionsHint(state, options),
        options,
        variant: 'chips',
      };
    }
    case 'news_coverage':
    case 'news_sections':
    case 'news_editors': {
      const options = localizeOnboardingOptions(['Skip'], state.chatLanguage);
      return {
        hint: phaseQuickOptionsHint(state, options),
        options,
        variant: 'chips',
      };
    }
    case 'page_content': {
      const options = state.pageContentWriteAwaitingKey
        ? localizeOnboardingOptions([PAGE_CONTENT_SKIP], state.chatLanguage)
        : localizeOnboardingOptions(['Write it for me', 'Skip'], state.chatLanguage);
      return {
        hint: phaseQuickOptionsHint(state, options),
        options,
        variant: 'chips',
      };
    }
    case 'address': {
      const field = state.addressCollectField;
      const options: string[] = [ONLINE_ONLY_ADDRESS_OPTION];
      if (field === 'suburb' || field === 'postal') {
        options.unshift(ADDRESS_SKIP_OPTION);
      }
      const localized = localizeOnboardingOptions(options, state.chatLanguage);
      return {
        hint: phaseQuickOptionsHint(state, localized),
        options: localized,
        variant: 'chips',
      };
    }
    case 'contact': {
      const options: string[] = [];
      if (state.contactCollectField === 'phone') {
        options.push(uiString(state.chatLanguage, 'contactSkipOption'));
      } else {
        if (state.email && !state.contactEmail?.trim()) {
          options.push(ownerEmailContactLabel(state.email));
        }
        options.push(uiString(state.chatLanguage, 'contactSkipOption'));
      }
      const contactOptions = options.map((o) =>
        o.startsWith('Use owner email:') ? o : localizeOnboardingOption(o, state.chatLanguage)
      );
      return {
        hint: phaseQuickOptionsHint(state, contactOptions),
        options: contactOptions,
        variant: 'chips',
      };
    }
    case 'social': {
      const options = [
        uiString(state.chatLanguage, 'socialSkipOption'),
        uiString(state.chatLanguage, 'socialFacebookIntent'),
        uiString(state.chatLanguage, 'socialInstagramIntent'),
      ];
      return {
        hint: phaseQuickOptionsHint(state, options),
        options,
        variant: 'chips',
      };
    }
    case 'brand_colors':
      return { hint: '', options: [], variant: 'chips' };
    case 'logo': {
      const step = state.brandingStep || 'logo_intro';
      const isBanner = step.startsWith('banner');
      const options: string[] = [];
      if (step === 'logo_describe') {
        const describeOptions = logoDescribeQuickReplyLabels(state.chatLanguage);
        return {
          hint: phaseQuickOptionsHint(state, describeOptions),
          options: describeOptions,
          variant: 'chips',
        };
      }
      if (step === 'banner_describe') {
        const describeOptions = bannerDescribeQuickReplyLabels(state.chatLanguage);
        return {
          hint: phaseQuickOptionsHint(state, describeOptions),
          options: describeOptions,
          variant: 'chips',
        };
      }
      if (step === 'banner_pick' && onboardingBannerAlreadySaved(state)) {
        options.push(uiString(state.chatLanguage, 'useUploadedBanner'));
        options.push('Upload my banner');
        options.push('Generate banner with AI');
      } else if (step === 'logo_pick' || step === 'banner_pick') {
        options.push(isBanner ? 'Generate banner with AI' : 'Generate logo with AI');
        if (isBanner ? !onboardingBannerAlreadySaved(state) : !onboardingLogoAlreadySaved(state)) {
          options.push(isBanner ? 'Skip banner for now' : 'Skip logo for now');
        }
      } else if (!isBanner && step === 'logo_intro' && onboardingLogoAlreadySaved(state)) {
        options.push(uiString(state.chatLanguage, 'useUploadedLogo'));
        options.push('Upload my logo');
        options.push('Generate logo with AI');
      } else if (isBanner && step === 'banner_intro' && onboardingBannerAlreadySaved(state)) {
        options.push(uiString(state.chatLanguage, 'useUploadedBanner'));
        options.push('Upload my banner');
        options.push('Generate banner with AI');
      } else {
        options.push(isBanner ? 'Upload my banner' : 'Upload my logo');
        options.push(isBanner ? 'Generate banner with AI' : 'Generate logo with AI');
        options.push(isBanner ? 'Skip banner for now' : 'Skip logo for now');
      }
      const logoOptions = localizeOnboardingOptions(options, state.chatLanguage);
      return {
        hint: phaseQuickOptionsHint(state, logoOptions),
        options: logoOptions,
        variant: 'chips',
      };
    }
    case 'layout':
      return { hint: '', options: [], variant: 'chips' };
    case 'products': {
      const step = state.productCollectStep || 'intro';
      const options: string[] = [];
      if (step === 'intro') {
        options.push(uiString(state.chatLanguage, 'productsAddLater'));
      }
      if (step === 'after_item') {
        if ((state.products?.length ?? 0) > 0) {
          options.push(uiString(state.chatLanguage, 'productsDoneAdding'));
        } else {
          options.push(uiString(state.chatLanguage, 'productsAddLater'));
        }
        options.push(uiString(state.chatLanguage, 'productsAddAnother'));
      }
      if (step === 'description_confirm') {
        options.push(uiString(state.chatLanguage, 'productsUseDraftDescription'));
      }
      if (step === 'photo') {
        options.push(uiString(state.chatLanguage, 'productsUploadPhoto'));
      }
      if (step === 'category' || step === 'photo' || step === 'stock') {
        options.push(uiString(state.chatLanguage, 'contactSkipOption'));
      }
      return {
        hint: phaseQuickOptionsHint(state, options),
        options,
        variant: 'chips',
      };
    }
    case 'review':
    case 'open_chat': {
      const options = localizeOnboardingOptions(['Back to review panel'], state.chatLanguage);
      return {
        hint: '',
        options: state.phase === 'open_chat' ? options : [],
        variant: 'chips',
      };
    }
    case 'optional_extras':
    case 'feature_consent':
      return { hint: '', options: [], variant: 'chips' };
    case 'payments_providers': {
      const options = localizeOnboardingOptions([...PAYMENT_PROVIDER_OPTIONS], state.chatLanguage);
      return {
        hint: phaseQuickOptionsHint(state, options),
        options,
        variant: 'chips',
      };
    }
    default:
      return { hint: '', options: [], variant: 'chips' };
  }
}

/** Map UI option labels to values the scripted flow understands. */
export function normalizeOnboardingQuickReply(
  label: string,
  phase: OnboardingPhase,
  chatLanguage?: string
): string {
  const t = canonicalizeOnboardingOption(label.trim(), chatLanguage);
  if (t === 'Type my own name' || /^type my company name$/i.test(t) || t === 'Continue') return '';
  if (t === ONLINE_ONLY_ADDRESS_OPTION) return ONLINE_ONLY_ADDRESS_OPTION;
  if (t === ADDRESS_SKIP_OPTION) return ADDRESS_SKIP_OPTION;
  if (/^use owner email/i.test(t) && phase === 'contact') return '__use_owner_email__';
  if (phase === 'account_email') {
    if (t === uiString(chatLanguage, 'ownerEmailMyAccount')) return '__owner_email_use_existing__';
    if (t === uiString(chatLanguage, 'ownerEmailUseDifferent')) return '__owner_email_use_different__';
  }
  if ((t === 'Skip' || t === SOCIAL_SKIP_OPTION) && phase === 'contact') return '__contact_skip__';
  if (t === 'Modern layout') return 'modern';
  if (t === 'Classic layout') return 'classic';
  if (t === 'Minimal layout') return 'minimal';
  if (t === 'Bold layout') return 'bold';
  if (t.startsWith('Indigo')) return '#4F46E5';
  if (t.startsWith('Green')) return '#047857';
  if (t.startsWith('Amber')) return '#B45309';
  if (t.startsWith('Purple')) return '#7C3AED';
  if (t.startsWith('Rose')) return '#E11D48';
  if (t === 'Custom (type hex)') return '';
  if (t === SOCIAL_SKIP_OPTION || t === 'Skip logo for now' || t === 'Skip banner for now') return 'skip';
  if (t === 'Generate logo with AI') return '__gen_logo__';
  if (t === 'Skip, surprise me') return LOGO_NOTES_SKIP_TOKEN;
  if (t === 'Just use my business name') return LOGO_NOTES_BUSINESS_NAME_TOKEN;
  if (t === 'Regenerate logo options' || t === 'Regenerate options') return REGEN_LOGO_TOKEN;
  if (t === REGEN_LOGO_TOKEN) return REGEN_LOGO_TOKEN;
  if (t === 'Generate banner with AI') return '__gen_banner__';
  if (t === uiString(chatLanguage, 'bannerDescribeUseSuggestionOption')) {
    return BANNER_NOTES_USE_SUGGESTION_TOKEN;
  }
  if (
    t === uiString(chatLanguage, 'bannerDescribeSkipOption') ||
    t === 'Use suggestion only'
  ) {
    return BANNER_NOTES_SKIP_TOKEN;
  }
  if (t === 'Regenerate banner options') return REGEN_BANNER_TOKEN;
  if (t === REGEN_BANNER_TOKEN) return REGEN_BANNER_TOKEN;
  if (t === 'Upload my logo') return '__upload_logo__';
  if (t === 'Upload my banner') return '__upload_banner__';
  if (t === uiString(chatLanguage, 'productsUploadPhoto') || t === 'Upload product photo') {
    return '__upload_product__';
  }
  if (t === uiString(chatLanguage, 'productsDoneAdding') || t === 'Done adding products') {
    return '__products_later__';
  }
  if (t === 'Use this logo') return ONBOARDING_USE_LOGO_TOKEN;
  if (t === 'Use this banner') return ONBOARDING_USE_BANNER_TOKEN;
  if (t === SOCIAL_FACEBOOK_INTENT) return '__social_facebook__';
  if (t === SOCIAL_INSTAGRAM_INTENT) return '__social_instagram__';
  if (t === PRODUCTS_ADD_LATER_OPTION || /add products later/i.test(t)) return '__products_later__';
  if (t === PRODUCTS_ADD_ANOTHER_OPTION) return '__products_another__';
  if (t === PRODUCTS_USE_DRAFT_DESCRIPTION_OPTION) return '__products_use_draft__';
  if (t === 'Jump to review panel' || t === 'Back to review panel') return 'go to review';
  if (t === 'Yoco') return '__pay_yoco__';
  if (t === 'PayFast') return '__pay_payfast__';
  if (t === 'Both Yoco and PayFast') return '__pay_both__';
  if (t === 'Decide later') return '__pay_later__';
  if (LANGUAGE_OPTIONS.some((l) => l.label === t)) return t;
  return t;
}

const LEGACY_HINT_IN_BUBBLE =
  /What can I do here\? Tap an option below or type your own answer\.?/gi;

/** Options render in the quick-reply UI — do not duplicate hint or bullets in chat bubbles. */
export function appendOptionsToMessage(message: string, _phase?: OnboardingPhase, _state?: OnboardingState): string {
  return stripOnboardingHintFromBubble(message);
}

export function stripOnboardingHintFromBubble(message: string): string {
  let text = message.replace(LEGACY_HINT_IN_BUBBLE, '').trim();
  text = text.replace(/\n{3,}/g, '\n\n');
  return text;
}