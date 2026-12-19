'use client';

import { useEffect, useState } from 'react';
import { AUTH_BRANDING_FALLBACK, type AuthBranding } from '@/components/auth/auth-types';

export function useAuthBranding(): AuthBranding {
  const [branding, setBranding] = useState<AuthBranding>(AUTH_BRANDING_FALLBACK);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch('/api/public/branding', { cache: 'no-store' });
        if (!res.ok) return;
        const data = (await res.json()) as AuthBranding;
        if (!cancelled) setBranding(data);
      } catch {
        /* keep fallback */
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  return branding;
}