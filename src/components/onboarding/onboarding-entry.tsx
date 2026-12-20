'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { OnboardingApp } from '@/components/onboarding/onboarding-app';
import { FirstVisitWalkthrough } from '@/components/onboarding/first-visit-walkthrough';
import { useDocumentTitle } from '@/lib/onboarding/use-document-title';
import { writeWalkthroughLangCookie } from '@/lib/onboarding/walkthrough-lang-cookie';
import { wtString } from '@/lib/i18n/walkthrough-copy';
import { WalkthroughControlsContext } from '@/components/onboarding/walkthrough-controls';
import { OnboardingCloneSite } from '@/components/onboarding/onboarding-clone-site';
import type { OnboardingCapturedDetails } from '@/lib/onboarding/onboarding-required-details';
import type { ScriptedChatLang } from '@/lib/i18n/scripted-chat-lang';
import {
  markWalkthroughSeen,
  saveWalkthroughLanguage,
  walkthroughLanguage,
  walkthroughSeen,
  type WalkthroughExit,
} from '@/lib/onboarding/walkthrough-flag';

type View =
  | { kind: 'pending' }
  | { kind: 'walkthrough'; mode: 'first-visit' | 'reopen' }
  | { kind: 'wizard' }
  | { kind: 'clone' };

/**
 * Unlaunched builder at "/": the first-visit walkthrough (show once, sb_walkthrough_v1),
 * then the chat wizard. "How it works" in the wizard reopens it without unmounting the wizard.
 * The language picked in the walkthrough is kept in sb_walkthrough_v1 and drives the
 * walkthrough, "How it works" and the wizard chrome until the wizard's language is chosen.
 */
export function OnboardingEntry() {
  const [view, setView] = useState<View>({ kind: 'pending' });
  const [lang, setLang] = useState<ScriptedChatLang>('en');
  const [cloneCapturedDetails, setCloneCapturedDetails] =
    useState<OnboardingCapturedDetails | null>(null);

  useEffect(() => {
    if (view.kind === 'clone' && !cloneCapturedDetails) {
      setView({ kind: 'wizard' });
    }
  }, [view, cloneCapturedDetails]);

  useEffect(() => {
    let seen: boolean;
    let saved: ScriptedChatLang | null;
    try {
      seen = walkthroughSeen(window.localStorage);
      saved = walkthroughLanguage(window.localStorage);
    } catch (err) {
      console.error('[walkthrough] localStorage could not be read; showing the walkthrough', err);
      seen = false;
      saved = null;
    }
    // eslint-disable-next-line react-hooks/set-state-in-effect -- localStorage is only readable after mount
    if (saved) setLang(saved);
    setView(seen ? { kind: 'wizard' } : { kind: 'walkthrough', mode: 'first-visit' });
  }, []);

  // Builder tab title in the remembered walkthrough language (once the view is known).
  useDocumentTitle(view.kind === 'wizard' ? wtString(lang, 'regionLabel') : null);
  useEffect(() => {
    if (view.kind === 'pending') return;
    // Mirror the remembered language for the server-rendered title (also covers records saved before the cookie existed).
    writeWalkthroughLangCookie(lang);
  }, [view.kind, lang]);

  const onLangChange = useCallback((next: ScriptedChatLang) => {
    setLang(next);
    try {
      saveWalkthroughLanguage(window.localStorage, next);
    } catch (err) {
      console.error('[walkthrough] localStorage could not save the chosen language', err);
    }
  }, []);

  const onExit = useCallback(
    (exit: WalkthroughExit, exitLang: ScriptedChatLang) => {
      if (view.kind === 'walkthrough' && view.mode === 'first-visit') {
        try {
          markWalkthroughSeen(window.localStorage, exit, exitLang);
        } catch (err) {
          console.error('[walkthrough] localStorage could not be written; it will show again next visit', err);
        }
      }
      setLang(exitLang);
      setView({ kind: 'wizard' });
      window.requestAnimationFrame(() => {
        document.querySelector<HTMLElement>('[data-testid="walkthrough-reopen"]')?.focus();
      });
    },
    [view]
  );

  const controls = useMemo(
    () => ({
      reopen: () => {
        setView({ kind: 'walkthrough', mode: 'reopen' });
        window.scrollTo({ top: 0 });
      },
      lang,
      setLang: onLangChange,
    }),
    [lang, onLangChange]
  );

  if (view.kind === 'pending') {
    return <div className="min-h-[100dvh]" aria-busy="true" data-testid="onboarding-entry-pending" />;
  }

  const walkthroughOpen = view.kind === 'walkthrough';
  const mountWizard = view.kind === 'wizard' || (view.kind === 'walkthrough' && view.mode === 'reopen');

  if (view.kind === 'clone' && cloneCapturedDetails) {
    return (
      <WalkthroughControlsContext.Provider value={controls}>
        <OnboardingCloneSite
          capturedDetails={cloneCapturedDetails}
          onBack={() => {
            setCloneCapturedDetails(null);
            setView({ kind: 'wizard' });
          }}
        />
      </WalkthroughControlsContext.Provider>
    );
  }

  return (
    <WalkthroughControlsContext.Provider value={controls}>
      {walkthroughOpen && view.kind === 'walkthrough' ? (
        <FirstVisitWalkthrough
          key={view.mode}
          mode={view.mode}
          initialLang={lang}
          onLangChange={onLangChange}
          onExit={onExit}
        />
      ) : null}
      {mountWizard ? (
        <div className={walkthroughOpen ? 'hidden' : 'contents'} data-testid="onboarding-wizard-host">
          <OnboardingApp
            walkthroughLang={lang}
            onCloneSite={(details) => {
              setCloneCapturedDetails(details);
              setView({ kind: 'clone' });
            }}
          />
        </div>
      ) : null}
    </WalkthroughControlsContext.Provider>
  );
}
