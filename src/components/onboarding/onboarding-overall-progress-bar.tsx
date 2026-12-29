'use client';

import { cn } from '@/lib/utils';

export function OnboardingOverallProgressBar({
  percent,
  ariaLabel,
  variant = 'terminal',
  className,
}: {
  percent: number;
  ariaLabel: string;
  variant?: 'terminal' | 'surface';
  className?: string;
}) {
  const value = Math.min(100, Math.max(0, Math.round(percent)));

  return (
    <div
      className={cn(
        'onboarding-overall-progress',
        variant === 'terminal' && 'onboarding-overall-progress--terminal',
        variant === 'surface' && 'onboarding-overall-progress--surface',
        className
      )}
    >
      <div
        role="progressbar"
        aria-valuenow={value}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label={ariaLabel}
        className="onboarding-overall-progress__track"
        data-testid="onboarding-overall-progress-bar"
      >
        <div className="onboarding-overall-progress__fill" style={{ width: `${value}%` }} />
      </div>
    </div>
  );
}