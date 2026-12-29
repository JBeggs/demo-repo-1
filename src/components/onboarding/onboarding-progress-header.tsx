'use client';

import { OnboardingOverallProgressBar } from '@/components/onboarding/onboarding-overall-progress-bar';
import { onboardingOverallProgress } from '@/lib/onboarding/onboarding-progress';
import type { OnboardingState } from '@/lib/onboarding/types';

export function OnboardingProgressHeader({
  state,
  language,
}: {
  state: OnboardingState;
  language: string;
}) {
  const { percent, description, ariaLabel } = onboardingOverallProgress(state, language);

  return (
    <div
      className="border-b border-[var(--border)] bg-[var(--surface)]/80 px-3 py-2 backdrop-blur-sm max-[400px]:px-3 max-[400px]:py-1.5 sm:space-y-1.5 sm:px-4 sm:py-2"
      data-testid="onboarding-progress-header"
    >
      <p
        className="min-w-0 text-[11px] font-medium leading-snug text-[var(--foreground)] [overflow-wrap:anywhere] sm:text-xs"
        data-testid="onboarding-progress-description"
      >
        {description}
      </p>
      <OnboardingOverallProgressBar percent={percent} ariaLabel={ariaLabel} variant="surface" />
    </div>
  );
}