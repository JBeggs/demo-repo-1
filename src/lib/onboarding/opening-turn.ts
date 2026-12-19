import type { ChatMessage } from './types';
import { LANGUAGE_OPTIONS } from '@/lib/i18n/onboarding-languages';
export const ONBOARDING_LANGUAGE_PROMPT =
  'Welcome! Which language would you like for this chat? / Welkom! Watter taal? / Siyakwamukela! Ulimi luni? / Wamkelekile! Ufuna ukuxoxa ngesiphi na ulwimi?';

export function languageQuickReplyLabels(): string[] {
  return LANGUAGE_OPTIONS.map((l) => l.label);
}

export function seedOpeningMessages(): ChatMessage[] {
  return [
    {
      id: 'opening-language',
      role: 'assistant',
      content: ONBOARDING_LANGUAGE_PROMPT,
      createdAt: Date.now(),
    },
  ];
}