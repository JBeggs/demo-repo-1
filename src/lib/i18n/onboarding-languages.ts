export type OnboardingLanguageCode = 'en' | 'af' | 'zu' | 'xh' | 'other';

export type LanguageOption = {
  code: OnboardingLanguageCode;
  label: string;
  speechLocale: string;
};

/** Only languages with full scripted copy or explicit AI translation for "other". */
export const LANGUAGE_OPTIONS: LanguageOption[] = [
  { code: 'en', label: 'English', speechLocale: 'en-ZA' },
  { code: 'af', label: 'Afrikaans', speechLocale: 'af-ZA' },
  { code: 'zu', label: 'isiZulu', speechLocale: 'zu-ZA' },
  { code: 'xh', label: 'isiXhosa', speechLocale: 'xh-ZA' },
  { code: 'other', label: 'Other (type yours)', speechLocale: 'en-ZA' },
];

export function resolveSpeechLocale(code: string, custom?: string): string {
  if (code === 'other' && custom?.trim()) {
    return custom.trim();
  }
  return LANGUAGE_OPTIONS.find((l) => l.code === code)?.speechLocale || 'en-ZA';
}

export function languageLabel(code: string): string {
  return LANGUAGE_OPTIONS.find((l) => l.code === code)?.label || code;
}