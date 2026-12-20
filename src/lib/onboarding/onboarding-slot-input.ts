import { uiString } from '@/lib/i18n/onboarding-ui';
import { SCRIPTED_CHAT_LANG_CODES } from '@/lib/i18n/scripted-chat-lang';
import type { OnboardingState } from './types';

const PASSWORD_SAVED_FALLBACK = /^password saved/i;

/** User messages that must not fill onboarding profile slots (confirmations, secrets, tokens). */
export function shouldIgnoreForSlotFilling(
  text: string,
  _state: OnboardingState
): boolean {
  const t = text.trim();
  if (!t) return false;
  for (const lang of SCRIPTED_CHAT_LANG_CODES) {
    if (t === uiString(lang, 'passwordSaved')) return true;
  }
  if (PASSWORD_SAVED_FALLBACK.test(t)) return true;
  if (/^__[\w]+__$/.test(t)) return true;
  return false;
}

export function slotFillingUserInput(text: string, state: OnboardingState): string {
  if (shouldIgnoreForSlotFilling(text, state)) return '';
  return text.trim();
}