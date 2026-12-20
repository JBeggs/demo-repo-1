'use client';

import { useEffect, useState } from 'react';

/** Keeps --onboarding-vh in sync with mobile browser chrome and keyboard (no offsetTop shrink). */
export function useOnboardingVisualViewport(active = true) {
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (!active || typeof window === 'undefined') return;

    const root = document.documentElement;
    const apply = () => {
      const vv = window.visualViewport;
      const inner = window.innerHeight;
      if (vv && vv.height > 0) {
        root.style.setProperty('--onboarding-vh', `${vv.height}px`);
      } else {
        root.style.setProperty('--onboarding-vh', `${inner}px`);
      }
      root.style.setProperty('--onboarding-vv-offset', '0px');
      setReady(true);
    };

    const syncAfterKeyboard = () => {
      apply();
      requestAnimationFrame(apply);
      window.setTimeout(apply, 120);
    };

    apply();
    const vv = window.visualViewport;
    vv?.addEventListener('resize', apply);
    vv?.addEventListener('scroll', apply);
    window.addEventListener('resize', apply);
    window.addEventListener('orientationchange', syncAfterKeyboard);
    window.addEventListener('pageshow', syncAfterKeyboard);
    window.addEventListener('focusout', syncAfterKeyboard);
    return () => {
      vv?.removeEventListener('resize', apply);
      vv?.removeEventListener('scroll', apply);
      window.removeEventListener('resize', apply);
      window.removeEventListener('orientationchange', syncAfterKeyboard);
      window.removeEventListener('pageshow', syncAfterKeyboard);
      window.removeEventListener('focusout', syncAfterKeyboard);
    };
  }, [active]);

  return ready;
}