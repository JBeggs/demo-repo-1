import { uiString } from '@/lib/i18n/onboarding-ui';
import { asScriptedChatLang } from '@/lib/i18n/scripted-chat-lang';
import type { OnboardingState } from './types';
import {
  sanitizeLogoGenerationNotes,
  suggestedBannerGenerationNotes,
} from './logo-generation-notes';

export const BANNER_NOTES_SKIP_TOKEN = '__banner_notes_skip__';
export const BANNER_NOTES_USE_SUGGESTION_TOKEN = '__banner_notes_use_suggestion__';
export const REGEN_BANNER_TOKEN = '__regen_banner__';

export function bannerDescribeQuickReplyLabels(language?: string): string[] {
  return [
    uiString(language, 'bannerDescribeUseSuggestionOption'),
    uiString(language, 'bannerDescribeSkipOption'),
  ];
}

export function assistantBannerDescribeMessage(
  state: OnboardingState,
  options?: { regenerate?: boolean; existingNotes?: string }
): string {
  const lang = asScriptedChatLang(state.chatLanguage);
  const suggestion = suggestedBannerGenerationNotes(state);
  let message = uiString(lang, 'bannerDescribeAsk');
  message += `\n\n${uiString(lang, 'bannerDescribeSuggestionPrefix')} ${suggestion}`;
  const notes = options?.existingNotes?.trim();
  if (options?.regenerate && notes) {
    message += `\n\n${uiString(lang, 'bannerDescribeExistingNotesPrefix')} ${notes}`;
  }
  return message;
}

export function prepareBannerGenerationState(
  state: OnboardingState,
  notes?: string
): OnboardingState {
  const clean = notes ? sanitizeLogoGenerationNotes(notes) : undefined;
  return {
    ...state,
    bannerGenerationNotes: clean || undefined,
    brandingStep: 'banner_intro',
    pendingImageGeneration: 'banner',
    brandImageGenerationStartedAt: Date.now(),
    bannerDescribeRegenerate: undefined,
  };
}

export function openBannerDescribeStep(
  state: OnboardingState,
  options: { regenerate?: boolean }
): OnboardingState {
  return {
    ...state,
    brandingStep: 'banner_describe',
    bannerDescribeRegenerate: options.regenerate ? true : undefined,
    pendingImageGeneration: undefined,
    brandImageCursorJob: undefined,
    imageGenerationError: undefined,
  };
}

export function bannerNotesForGeneration(
  state: OnboardingState,
  choice: 'typed' | 'suggestion' | 'skip',
  typed?: string
): string | undefined {
  if (choice === 'typed' && typed) {
    return sanitizeLogoGenerationNotes(typed) || undefined;
  }
  if (choice === 'suggestion' || choice === 'skip') {
    return suggestedBannerGenerationNotes(state);
  }
  return suggestedBannerGenerationNotes(state);
}