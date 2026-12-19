import { cookies } from 'next/headers';
import type { ScriptedChatLang } from '@/lib/i18n/scripted-chat-lang';
import {
  WALKTHROUGH_LANG_COOKIE,
  parseWalkthroughLangCookie,
} from '@/lib/onboarding/walkthrough-lang-cookie';

/** Remembered walkthrough language from the cookie mirror, or null when none was picked. */
export async function walkthroughLangFromCookie(): Promise<ScriptedChatLang | null> {
  const store = await cookies();
  return parseWalkthroughLangCookie(store.get(WALKTHROUGH_LANG_COOKIE)?.value);
}
