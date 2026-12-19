'use client';

import { onboardingProgressForPhase } from '@/lib/onboarding/onboarding-progress';
import type { OnboardingState } from '@/lib/onboarding/types';
import { uiString } from '@/lib/i18n/onboarding-ui';
import { cn } from '@/lib/utils';

export function OnboardingProgressHeader({
  state,
  language,
}: {
  state: OnboardingState;
  language: string;
}) {
  const { sectionLabel, sectionIndex, sectionTotal, stepInSection, stepsInSection } =
    onboardingProgressForPhase(state, language);
  const pct = Math.min(
    100,
    Math.round((stepInSection / Math.max(stepsInSection, 1)) * 100)
  );

  const sectionWordFull = uiString(language, 'progressSectionWord');
  const stepWordFull = uiString(language, 'progressStepWord');
  const sectionWord =
    language === 'af'
      ? 'Afd'
      : language === 'zu'
        ? 'Isig'
        : language === 'xh'
          ? 'Icd'
          : sectionWordFull.slice(0, 3);
  const stepWord =
    language === 'af' ? 'St' : language === 'zu' ? 'Isin' : language === 'xh' ? 'Iny' : stepWordFull.slice(0, 4);

  return (
    <div
      className="border-b border-[var(--border)] bg-[var(--surface)]/80 px-3 py-2 backdrop-blur-sm max-[400px]:px-3 max-[400px]:py-1.5 sm:space-y-1.5 sm:px-4 sm:py-2"
      data-testid="onboarding-progress-header"
    >
      <div className="flex items-center gap-2 text-xs text-[var(--muted)] max-[400px]:mb-1 sm:justify-between">
        <span className="min-w-0 flex-1 font-medium text-[var(--foreground)] max-[400px]:text-[11px]">
          <span className="max-[400px]:hidden">
            {sectionLabel}
            <span className="ml-1.5 font-normal text-[var(--muted)]">
              · {sectionWordFull} {sectionIndex}/{sectionTotal}
            </span>
          </span>
          <span className="hidden max-[400px]:inline break-words leading-snug">
            {sectionLabel} · {sectionWord} {sectionIndex}/{sectionTotal} · {stepWord}{' '}
            {stepInSection}/{stepsInSection}
          </span>
        </span>
        <span className="shrink-0 max-[400px]:hidden">
          {stepWordFull} {stepInSection} / {stepsInSection}
        </span>
      </div>
      <div className="h-1 overflow-hidden rounded-full bg-[var(--border)] sm:h-1.5">
        <div
          className={cn(
            'h-full rounded-full bg-indigo-500 transition-all duration-500 ease-out dark:bg-indigo-400'
          )}
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}