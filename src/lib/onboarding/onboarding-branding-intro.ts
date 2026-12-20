import { assistantMessage } from '@/lib/i18n/onboarding-assistant-copy';
import type { ScriptedChatLang } from '@/lib/i18n/scripted-chat-lang';
import type { OnboardingState } from './types';
import { onboardingBannerAlreadySaved, onboardingLogoAlreadySaved } from './onboarding-image-upload-turn';

/** Assistant bubble for logo/banner collect steps (never mix logo copy on banner steps). */
export function assistantBrandingStepIntro(
  lang: ScriptedChatLang,
  brandingStep: OnboardingState['brandingStep'],
  state: OnboardingState
): string {
  const step = brandingStep || 'logo_intro';
  if (step.startsWith('banner') || step === 'banner_pick') {
    if (onboardingBannerAlreadySaved(state)) {
      return assistantMessage(lang, 'bannerAlreadySavedIntro');
    }
    return assistantMessage(lang, 'bannerIntroShort');
  }
  if (onboardingLogoAlreadySaved(state)) {
    return assistantMessage(lang, 'logoAlreadySavedIntro');
  }
  return assistantMessage(lang, 'logoIntroShort');
}