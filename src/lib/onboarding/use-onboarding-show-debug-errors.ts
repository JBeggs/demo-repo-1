'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import type { OnboardingApiMeta } from './onboarding-debug-types';

export function useOnboardingShowDebugErrors() {
  const [showDebugErrors, setShowDebugErrors] = useState(false);
  const loaded = useRef(false);

  useEffect(() => {
    if (loaded.current) return;
    loaded.current = true;
    void fetch('/api/onboarding/config', { credentials: 'include' })
      .then((r) => r.json())
      .then((d: OnboardingApiMeta) => {
        if (typeof d.showDebugErrors === 'boolean') {
          setShowDebugErrors(d.showDebugErrors);
        }
      })
      .catch(() => undefined);
  }, []);

  const ingestOnboardingApiMeta = useCallback((data: OnboardingApiMeta | null | undefined) => {
    if (data && typeof data.showDebugErrors === 'boolean') {
      setShowDebugErrors(data.showDebugErrors);
    }
  }, []);

  return { showDebugErrors, ingestOnboardingApiMeta };
}