import { uiString } from '@/lib/i18n/onboarding-ui';
import { asScriptedChatLang } from '@/lib/i18n/scripted-chat-lang';
import type { OnboardingState } from './types';
import { sanitizeLogoGenerationNotes } from './logo-generation-notes';

export const LOGO_NOTES_SKIP_TOKEN = '__logo_notes_skip__';
export const LOGO_NOTES_BUSINESS_NAME_TOKEN = '__logo_notes_business_name__';
export const REGEN_LOGO_TOKEN = '__regen_logo__';

export function logoDescribeQuickReplyLabels(language?: string): string[] {
  return [
    uiString(language, 'logoDescribeSkipOption'),
    uiString(language, 'logoDescribeBusinessNameOption'),
  ];
}

export function assistantLogoDescribeMessage(
  language: string | undefined,
  options?: { regenerate?: boolean; existingNotes?: string }
): string {
  const lang = asScriptedChatLang(language);
  let message = uiString(lang, 'logoDescribeAsk');
  const notes = options?.existingNotes?.trim();
  if (options?.regenerate && notes) {
    message += `\n\n${uiString(lang, 'logoDescribeExistingNotesPrefix')} ${notes}`;
  }
  return message;
}

export function prepareLogoGenerationState(
  state: OnboardingState,
  notes?: string
): OnboardingState {
  const clean = notes ? sanitizeLogoGenerationNotes(notes) : undefined;
  return {
    ...state,
    logoGenerationNotes: clean || undefined,
    brandingStep: 'logo_intro',
    pendingImageGeneration: 'logo',
    brandImageGenerationStartedAt: Date.now(),
    logoDescribeRegenerate: undefined,
  };
}

export function openLogoDescribeStep(
  state: OnboardingState,
  options: { regenerate?: boolean }
): OnboardingState {
  return {
    ...state,
    brandingStep: 'logo_describe',
    logoDescribeRegenerate: options.regenerate ? true : undefined,
    pendingImageGeneration: undefined,
    brandImageCursorJob: undefined,
    imageGenerationError: undefined,
  };
}