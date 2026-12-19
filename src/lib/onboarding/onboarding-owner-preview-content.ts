import type { OnboardingState } from './types';
import type { LayoutThumbnailOwnerContent } from '@/components/onboarding/onboarding-layout-thumbnail';
import { asScriptedChatLang } from '@/lib/i18n/scripted-chat-lang';
import { localizeOnboardingOption } from '@/lib/i18n/onboarding-option-copy';

const PREVIEW_DEFAULTS: Record<
  'en' | 'af' | 'zu' | 'xh',
  { company: string; cta: string }
> = {
  en: { company: 'Your business', cta: 'Shop now' },
  af: { company: 'Jou besigheid', cta: 'Koop nou' },
  zu: { company: 'Ibhizinisi lakho', cta: 'Thenga manje' },
  xh: { company: 'Ishishini lakho', cta: 'Thenga ngoku' },
};

/** Owner-facing mini preview data derived from onboarding draft state. */
export function onboardingOwnerPreviewContent(
  state: OnboardingState
): LayoutThumbnailOwnerContent {
  const lang = asScriptedChatLang(state.chatLanguage);
  const defaults = PREVIEW_DEFAULTS[lang];

  const pageHero =
    state.pageContent?.shop?.heading ||
    state.pageContent?.about?.heading ||
    state.pageContent?.contact?.heading;
  // whatYouSell / description / primaryCta hold the canonical (English) option text; show the
  // wizard-language wording.
  const localized = (v: string | undefined) =>
    v ? localizeOnboardingOption(v.trim(), state.chatLanguage) : v;
  const pageIntro =
    state.pageContent?.shop?.intro ||
    state.pageContent?.about?.intro ||
    localized(state.description) ||
    localized(state.whatYouSell);

  const products = (state.products ?? [])
    .filter((p) => p.name?.trim())
    .slice(0, 4)
    .map((p) => ({
      name: p.name.trim(),
      price: p.price,
      imageDataUrl: p.imageDataUrl,
    }));

  return {
    companyName: state.companyName?.trim() || defaults.company,
    logoDataUrl: state.logoDataUrl,
    heroHeading: pageHero?.trim() || localized(state.whatYouSell) || state.companyName?.trim(),
    heroIntro: pageIntro?.trim(),
    primaryCta: localized(state.primaryCta) || defaults.cta,
    products: products.length ? products : undefined,
  };
}