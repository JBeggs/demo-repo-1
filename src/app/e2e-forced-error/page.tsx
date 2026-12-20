'use client';

import { useEffect, useState } from 'react';
import { OnboardingDebugErrorToggle } from '@/components/onboarding/onboarding-debug-error-toggle';
import type { OnboardingClientDebugError } from '@/lib/onboarding/onboarding-debug-types';
import { debugErrorFromApi } from '@/lib/onboarding/onboarding-debug-client';

export default function E2eForcedErrorPage() {
  const [debug, setDebug] = useState<OnboardingClientDebugError | null>(null);
  const [show, setShow] = useState(false);

  useEffect(() => {
    if (process.env.NEXT_PUBLIC_E2E_TEST_HELPERS !== 'true') return;
    void (async () => {
      const res = await fetch('/api/test/e2e/forced-error');
      const data = await res.json();
      setShow(Boolean(data.showDebugErrors));
      setDebug(debugErrorFromApi(Boolean(data.showDebugErrors), data) ?? null);
    })();
  }, []);

  if (process.env.NEXT_PUBLIC_E2E_TEST_HELPERS !== 'true') {
    return <p className="p-8 text-sm text-[var(--muted)]">Not available</p>;
  }

  return (
    <main className="mx-auto max-w-lg p-8">
      <h1 className="text-lg font-semibold">E2E forced error harness</h1>
      <OnboardingDebugErrorToggle showDebugErrors={show} debug={debug} />
    </main>
  );
}