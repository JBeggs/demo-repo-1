import type { OnboardingState } from '@/lib/onboarding/types';
import { resolvePhaseFromAnswers } from '@/lib/onboarding/phase-resume';
import { mustChooseLanguageFirst } from '@/lib/onboarding/language-gate';
import { isScriptedChatLang } from '@/lib/i18n/scripted-chat-lang';

/** Scripted chat is the intentional path for these; LLM is not used. */
export function onboardingChatUsesLlm(state: OnboardingState): boolean {
  const resolved = resolvePhaseFromAnswers(state);
  if (mustChooseLanguageFirst(resolved)) return false;
  if (isScriptedChatLang(resolved.chatLanguage)) return false;
  if (
    resolved.phase === 'choose_plan' ||
    resolved.phase === 'account_password' ||
    resolved.phase === 'account_email' ||
    resolved.phase === 'products'
  ) {
    return false;
  }
  return true;
}