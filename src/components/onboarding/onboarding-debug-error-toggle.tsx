'use client';

import { useState } from 'react';
import type { OnboardingClientDebugError } from '@/lib/onboarding/onboarding-debug-types';
import { formatOnboardingDebugErrorLine } from '@/lib/onboarding/onboarding-debug-client';
import { uiString } from '@/lib/i18n/onboarding-ui';

export function OnboardingDebugErrorToggle({
  lang = 'en',
  showDebugErrors,
  debug,
}: {
  lang?: string;
  showDebugErrors: boolean;
  debug?: OnboardingClientDebugError | null;
}) {
  const [open, setOpen] = useState(true);
  if (!showDebugErrors || !debug) return null;
  const line = formatOnboardingDebugErrorLine(debug);
  if (!line) return null;

  return (
    <div className="mt-2" data-testid="onboarding-debug-error-line">
      {open ? (
        <p className="break-words font-mono text-xs leading-snug [overflow-wrap:anywhere] text-[var(--muted)]">{line}</p>
      ) : null}
      <button
        type="button"
        className="mt-1 text-xs font-medium text-[var(--muted)] underline-offset-2 hover:underline"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
      >
        {open ? uiString(lang, 'hideTechnicalDetails') : uiString(lang, 'showTechnicalDetails')}
      </button>
    </div>
  );
}