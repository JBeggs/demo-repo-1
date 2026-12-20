'use client';

import { useEffect, useState } from 'react';

/** Keeps --onboarding-vh / --onboarding-vv-offset in sync with mobile Safari toolbars. */
export function useOnboardingVisualViewport(active = true) {
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (!active || typeof window === 'undefined') return;

    const root = document.documentElement;
    const apply = () => {
      const vv = window.visualViewport;
      const inner = window.innerHeight;
      if (vv && vv.height > 0) {
        root.style.setProperty('--onboarding-vv-offset', `${Math.max(0, vv.offsetTop)}px`);
        root.style.setProperty('--onboarding-vh', `${vv.height}px`);
      } else {
        root.style.setProperty('--onboarding-vv-offset', '0px');
        root.style.setProperty('--onboarding-vh', `${inner}px`);
      }
      setReady(true);
    };

    apply();
    const vv = window.visualViewport;
    vv?.addEventListener('resize', apply);
    vv?.addEventListener('scroll', apply);
    window.addEventListener('resize', apply);
    return () => {
      vv?.removeEventListener('resize', apply);
      vv?.removeEventListener('scroll', apply);
      window.removeEventListener('resize', apply);
    };
  }, [active]);

  return ready;
}