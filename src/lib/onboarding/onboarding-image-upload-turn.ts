import { uiString } from '@/lib/i18n/onboarding-ui';
import type { OnboardingState } from './types';
import { isDataImageUrl } from './onboarding-image-attachments';
import { clearBrandImageTransientsForKind } from './brand-image-generation';

export const ONBOARDING_LOGO_IMAGE_TOKEN = '__onboarding_logo_image__';
export const ONBOARDING_BANNER_IMAGE_TOKEN = '__onboarding_banner_image__';
export const ONBOARDING_PRODUCT_IMAGE_TOKEN = '__onboarding_product_image__';
export const ONBOARDING_USE_LOGO_TOKEN = '__use_uploaded_logo__';
export const ONBOARDING_USE_BANNER_TOKEN = '__use_uploaded_banner__';

export const ONBOARDING_IMAGE_UPLOAD_TOKENS = [
  ONBOARDING_LOGO_IMAGE_TOKEN,
  ONBOARDING_BANNER_IMAGE_TOKEN,
  ONBOARDING_PRODUCT_IMAGE_TOKEN,
] as const;

export type OnboardingImageUploadKind = 'logo' | 'banner' | 'product';

export function outboundTokenForImageUpload(kind: OnboardingImageUploadKind): string {
  if (kind === 'logo') return ONBOARDING_LOGO_IMAGE_TOKEN;
  if (kind === 'banner') return ONBOARDING_BANNER_IMAGE_TOKEN;
  return ONBOARDING_PRODUCT_IMAGE_TOKEN;
}

export function imageUploadChatLabel(language: string | undefined, kind: OnboardingImageUploadKind): string {
  if (kind === 'logo') return uiString(language, 'logoUploadedChat');
  if (kind === 'banner') return uiString(language, 'bannerUploadedChat');
  return uiString(language, 'productPhotoUploadedChat');
}

export function isOnboardingImageUploadToken(text: string): boolean {
  const t = text.trim();
  return (ONBOARDING_IMAGE_UPLOAD_TOKENS as readonly string[]).includes(t);
}

export function onboardingLogoAlreadySaved(state: OnboardingState): boolean {
  return Boolean(state.logoDataUrl?.trim() || state.logoStoredLocally);
}

export function onboardingBannerAlreadySaved(state: OnboardingState): boolean {
  return Boolean(state.bannerDataUrl?.trim() || state.bannerStoredLocally);
}

/** Infer which brand/product slot an pasted data URL belongs to. */
export function resolveOnboardingImageUploadKind(
  state: OnboardingState,
  dataUrl: string
): OnboardingImageUploadKind | null {
  if (!isDataImageUrl(dataUrl)) return null;
  if (state.phase === 'products' && state.productCollectStep === 'photo') {
    return 'product';
  }
  if (state.phase === 'logo') {
    const step = state.brandingStep || 'logo_intro';
    if (step.startsWith('banner') || step === 'banner_pick') return 'banner';
    return 'logo';
  }
  return 'logo';
}

const SCRIPTED_UPLOAD_LABEL_LANGS = ['en', 'af', 'zu', 'xh'] as const;

/** Resolve logo/banner upload from chat line (tokens, localized labels, or inline data URLs). */
export function brandingImageUploadPayload(
  rawInput: string,
  state: OnboardingState
): { kind: 'logo' | 'banner'; dataUrl: string } | null {
  const t = rawInput.trim();
  if (t === ONBOARDING_BANNER_IMAGE_TOKEN && state.bannerDataUrl?.trim()) {
    return { kind: 'banner', dataUrl: state.bannerDataUrl };
  }
  if (t === ONBOARDING_LOGO_IMAGE_TOKEN && state.logoDataUrl?.trim()) {
    return { kind: 'logo', dataUrl: state.logoDataUrl };
  }
  for (const lang of SCRIPTED_UPLOAD_LABEL_LANGS) {
    if (t === imageUploadChatLabel(lang, 'banner') && state.bannerDataUrl?.trim()) {
      return { kind: 'banner', dataUrl: state.bannerDataUrl };
    }
    if (t === imageUploadChatLabel(lang, 'logo') && state.logoDataUrl?.trim()) {
      return { kind: 'logo', dataUrl: state.logoDataUrl };
    }
  }
  if (isDataImageUrl(t) && state.phase === 'logo') {
    const kind = resolveOnboardingImageUploadKind(state, t);
    if (kind === 'banner' || kind === 'logo') {
      return { kind, dataUrl: t };
    }
  }
  return null;
}

export function shouldApplyBrandingImageUpload(
  kind: 'logo' | 'banner',
  brandingStep: OnboardingState['brandingStep'],
  rawInput: string
): boolean {
  const step = brandingStep || 'logo_intro';
  const t = rawInput.trim();
  if (kind === 'banner') {
    if (t === ONBOARDING_BANNER_IMAGE_TOKEN) return true;
    for (const lang of SCRIPTED_UPLOAD_LABEL_LANGS) {
      if (t === imageUploadChatLabel(lang, 'banner')) return true;
    }
    return step.startsWith('banner') || step === 'banner_pick';
  }
  if (t === ONBOARDING_LOGO_IMAGE_TOKEN) return true;
  for (const lang of SCRIPTED_UPLOAD_LABEL_LANGS) {
    if (t === imageUploadChatLabel(lang, 'logo')) return true;
  }
  return step.startsWith('logo') || step === 'logo_pick' || step === 'logo_intro';
}

export function applyImageUploadToState(
  state: OnboardingState,
  kind: OnboardingImageUploadKind,
  dataUrl: string
): OnboardingState {
  if (kind === 'logo') {
    return clearBrandImageTransientsForKind(
      {
        ...state,
        logoDataUrl: dataUrl,
        generatedLogoCandidates: undefined,
      },
      'logo'
    );
  }
  if (kind === 'banner') {
    return clearBrandImageTransientsForKind(
      {
        ...state,
        bannerDataUrl: dataUrl,
        generatedBannerCandidates: undefined,
      },
      'banner'
    );
  }
  return {
    ...state,
    productDraft: {
      ...state.productDraft,
      imageDataUrl: dataUrl,
    },
  };
}