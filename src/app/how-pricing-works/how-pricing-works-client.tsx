'use client';

import { useEffect, useState } from 'react';
import { FirstVisitWalkthrough } from '@/components/onboarding/first-visit-walkthrough';
import type { ScriptedChatLang } from '@/lib/i18n/scripted-chat-lang';
import {
  saveWalkthroughLanguage,
  walkthroughLanguage,
} from '@/lib/onboarding/walkthrough-flag';

/**
 * Same walkthrough, opened at the pricing step. Starts in the language remembered in
 * sb_walkthrough_v1 (English when none was picked) and remembers a language picked here.
 * It never changes whether the first-visit walkthrough is shown.
 */
export function HowPricingWorksClient() {
  const [lang, setLang] = useState<ScriptedChatLang | null>(null);
  useEffect(() => {
    let saved: ScriptedChatLang | null;
    try {
      saved = walkthroughLanguage(window.localStorage);
    } catch (err) {
      console.error('[walkthrough] localStorage could not be read; using English', err);
      saved = null;
    }
    // eslint-disable-next-line react-hooks/set-state-in-effect -- localStorage is only readable after mount
    setLang(saved ?? 'en');
  }, []);
  if (!lang) return <div className="min-h-[100dvh]" aria-busy="true" />;
  return (
    <FirstVisitWalkthrough
      mode="page"
      initialLang={lang}
      initialStep="pricing"
      onLangChange={(next) => {
        try {
          saveWalkthroughLanguage(window.localStorage, next);
        } catch (err) {
          console.error('[walkthrough] localStorage could not save the chosen language', err);
        }
      }}
    />
  );
}
