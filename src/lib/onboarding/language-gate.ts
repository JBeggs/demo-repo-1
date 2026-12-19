import type { ChatMessage, OnboardingState } from './types';
import { languageQuickReplyLabels, seedOpeningMessages } from './opening-turn';
import { clearTransientOnboardingState } from './onboarding-transient';

/** Language must be chosen before any other onboarding step (including AI). */
export function mustChooseLanguageFirst(state: OnboardingState): boolean {
  return !state.chatLanguage;
}

export function resetToLanguageStep(state: OnboardingState): {
  state: OnboardingState;
  messages: ChatMessage[];
  quickReplies: string[];
} {
  return {
    state: clearTransientOnboardingState({
      ...state,
      phase: 'language',
      chatLanguage: undefined,
      chatLanguageCustom: undefined,
      awaitingLanguageName: false,
    }),
    messages: seedOpeningMessages(),
    quickReplies: languageQuickReplyLabels(),
  };
}

export function ensureLanguageFirst(
  state: OnboardingState,
  messages: ChatMessage[]
): {
  state: OnboardingState;
  messages: ChatMessage[];
  quickReplies: string[] | null;
} {
  if (!mustChooseLanguageFirst(state)) {
    return { state, messages, quickReplies: null };
  }
  if (state.phase !== 'language' && (state.email || state.companyName || state.brandingStep)) {
    return {
      state: { ...state, chatLanguage: state.chatLanguage || 'en' },
      messages,
      quickReplies: null,
    };
  }
  const reset = resetToLanguageStep(state);
  return { state: reset.state, messages: reset.messages, quickReplies: reset.quickReplies };
}