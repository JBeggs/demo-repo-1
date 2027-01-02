import { uiString } from '@/lib/i18n/onboarding-ui';
import type { OnboardingState } from './types';

/** Placeholder for the main chat composer on free-text onboarding steps. */
export function onboardingInputPlaceholder(state: OnboardingState): string {
  const lang = state.chatLanguage || 'en';

  switch (state.phase) {
    case 'account_names': {
      if (state.socialProfileEditMode) {
        const editPhase = state.socialEditPhase ?? 'first_name';
        return uiString(
          state.chatLanguage,
          editPhase === 'last_name' ? 'accountLastNamePrompt' : 'accountFirstNamePrompt'
        );
      }
      return uiString(
        state.chatLanguage,
        state.firstName?.trim() ? 'accountLastNamePrompt' : 'accountFirstNamePrompt'
      );
    }
    case 'account_email':
      return uiString(lang, 'placeholderOwnerEmail');
    case 'company_name':
      return uiString(lang, 'placeholderCompanyName');
    case 'business_context':
      return uiString(lang, 'placeholderContextAnswer');
    case 'address': {
      const field = state.addressCollectField || 'street';
      if (field === 'suburb') return uiString(lang, 'placeholderAddressSuburb');
      if (field === 'city') return uiString(lang, 'placeholderAddressCity');
      if (field === 'postal') return uiString(lang, 'placeholderAddressPostal');
      return uiString(lang, 'placeholderAddressStreet');
    }
    case 'contact':
      return state.contactCollectField === 'phone'
        ? uiString(lang, 'placeholderContactPhone')
        : uiString(lang, 'placeholderContactEmail');
    case 'social':
      return uiString(lang, 'placeholderSocialUrl');
    case 'products': {
      const step = state.productCollectStep || 'intro';
      if (step === 'price') return uiString(lang, 'placeholderProductPrice');
      if (step === 'description' || step === 'description_confirm') {
        return uiString(lang, 'placeholderProductDescription');
      }
      if (step === 'stock') return uiString(lang, 'placeholderProductStock');
      if (step === 'photo') return uiString(lang, 'placeholderProductPhoto');
      return uiString(lang, 'placeholderProductName');
    }
    case 'page_content':
      return uiString(lang, 'placeholderPageContent');
    case 'custom_domain_name':
      return uiString(lang, 'placeholderCustomDomain');
    case 'calcom_booking_link':
      return uiString(lang, 'placeholderCalcomBookingUrl');
    case 'news_coverage':
    case 'news_sections':
    case 'news_editors':
      return uiString(lang, 'placeholderNewsFreeText');
    case 'brand_colors':
      return uiString(lang, 'placeholderBrandHex');
    case 'logo': {
      if (state.brandingStep === 'logo_describe') {
        return uiString(lang, 'logoDescribePrompt');
      }
      if (state.brandingStep === 'banner_describe') {
        return uiString(lang, 'bannerDescribePrompt');
      }
      return uiString(lang, 'inputPlaceholder');
    }
    default:
      return uiString(lang, 'inputPlaceholder');
  }
}