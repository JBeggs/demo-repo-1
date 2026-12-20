import { isScriptedChatLang, type ScriptedChatLang } from '@/lib/i18n/scripted-chat-lang';

/**
 * Mirror of the walkthrough language (sb_walkthrough_v1 .lang) that the server can read, so
 * the route metadata renders the localized tab title on the server. localStorage alone is
 * invisible to the server, which left the English metadata title until client code ran.
 */
export const WALKTHROUGH_LANG_COOKIE = 'sb_walkthrough_lang';

export function parseWalkthroughLangCookie(value: string | undefined): ScriptedChatLang | null {
  return value && isScriptedChatLang(value) ? (value as ScriptedChatLang) : null;
}

/** Write (or clear, when lang is null) the cookie mirror from the browser. */
export function writeWalkthroughLangCookie(lang: ScriptedChatLang | null): void {
  if (typeof document === 'undefined') return;
  document.cookie = lang
    ? WALKTHROUGH_LANG_COOKIE + '=' + lang + '; Path=/; Max-Age=31536000; SameSite=Lax'
    : WALKTHROUGH_LANG_COOKIE + '=; Path=/; Max-Age=0; SameSite=Lax';
}
