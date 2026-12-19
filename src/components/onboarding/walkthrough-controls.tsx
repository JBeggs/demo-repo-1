'use client';

import { createContext, useContext } from 'react';
import type { ScriptedChatLang } from '@/lib/i18n/scripted-chat-lang';

/** Lets the wizard toolbar reopen the first-visit walkthrough ("How it works"). */
export type WalkthroughControls = {
  reopen: () => void;
  /** Language picked in the walkthrough (sb_walkthrough_v1). */
  lang: ScriptedChatLang;
  /** A language chosen in the wizard becomes the remembered walkthrough language. */
  setLang: (lang: ScriptedChatLang) => void;
};

export const WalkthroughControlsContext = createContext<WalkthroughControls | null>(null);

export function useWalkthroughControls(): WalkthroughControls | null {
  return useContext(WalkthroughControlsContext);
}
