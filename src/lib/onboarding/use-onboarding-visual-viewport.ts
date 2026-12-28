'use client';

import { useEffect, useState } from 'react';
import { isOnboardingTerminalCompactViewport } from './onboarding-terminal-viewport-layout';

export type OnboardingVisualViewportLayout = {
  ready: boolean;
  viewportHeight: number;
  terminalCompact: boolean;
};

/** Keeps --onboarding-vh and --onboarding-vv-offset in sync with the mobile visual viewport (keyboard-aware). */
export function useOnboardingVisualViewport(active = true): OnboardingVisualViewportLayout {
  const [layout, setLayout] = useState<OnboardingVisualViewportLayout>({
    ready: false,
    viewportHeight: 0,
    terminalCompact: false,
  });

  useEffect(() => {
    if (!active || typeof window === 'undefined') return;

    const root = document.documentElement;
    const apply = () => {
      const vv = window.visualViewport;
      const inner = window.innerHeight;
      const height = vv && vv.height > 0 ? vv.height : inner;
      root.style.setProperty('--onboarding-vh', `${height}px`);
      if (vv) {
        root.style.setProperty('--onboarding-vv-offset', `${Math.max(0, vv.offsetTop)}px`);
      } else {
        root.style.setProperty('--onboarding-vv-offset', '0px');
      }
      setLayout({
        ready: true,
        viewportHeight: height,
        terminalCompact: isOnboardingTerminalCompactViewport(height),
      });
    };

    apply();
    const vv = window.visualViewport;
    vv?.addEventListener('resize', apply);
    vv?.addEventListener('scroll', apply);
    window.addEventListener('resize', apply);
    window.addEventListener('orientationchange', apply);
    return () => {
      vv?.removeEventListener('resize', apply);
      vv?.removeEventListener('scroll', apply);
      window.removeEventListener('resize', apply);
      window.removeEventListener('orientationchange', apply);
    };
  }, [active]);

  return layout;
}