/** Languages with full scripted onboarding copy (no silent English fallback). */
export const SCRIPTED_CHAT_LANG_CODES = ['en', 'af', 'zu', 'xh'] as const;
export type ScriptedChatLang = (typeof SCRIPTED_CHAT_LANG_CODES)[number];

const SCRIPTED_SET = new Set<string>(SCRIPTED_CHAT_LANG_CODES);

export function isScriptedChatLang(lang: string | undefined): lang is ScriptedChatLang {
  return Boolean(lang && SCRIPTED_SET.has(lang));
}

export function asScriptedChatLang(lang: string | undefined): ScriptedChatLang {
  if (lang && SCRIPTED_SET.has(lang)) return lang as ScriptedChatLang;
  return 'en';
}