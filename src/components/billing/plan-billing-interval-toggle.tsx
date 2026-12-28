'use client';

import { cn } from '@/lib/utils';
import type { BillingInterval } from '@/config/billing-checkout';
import { uiString } from '@/lib/i18n/onboarding-ui';
import { wizardToggleSegmentClass } from '@/lib/onboarding/wizard-selectable-option';

export function PlanBillingIntervalToggle({
  value,
  onChange,
  className,
  lang = 'en',
}: {
  value: BillingInterval;
  onChange: (interval: BillingInterval) => void;
  className?: string;
  lang?: string;
}) {
  return (
    <div
      className={cn(
        'flex w-full max-w-full min-w-0 rounded-lg border border-[var(--border)] bg-[var(--surface)] p-0.5 sm:inline-flex sm:w-auto',
        className
      )}
      role="radiogroup"
      aria-label={uiString(lang, 'billingIntervalAria')}
      data-testid="plan-billing-interval-toggle"
    >
      <IntervalButton
        selected={value === 'monthly'}
        onClick={() => onChange('monthly')}
        testId="plan-interval-monthly"
        label={uiString(lang, 'billingMonthly')}
      />
      <IntervalButton
        selected={value === 'annual'}
        onClick={() => onChange('annual')}
        testId="plan-interval-annual"
        label={uiString(lang, 'billingAnnual')}
      />
    </div>
  );
}

function IntervalButton({
  label,
  selected,
  onClick,
  testId,
}: {
  label: string;
  selected: boolean;
  onClick: () => void;
  testId: string;
}) {
  return (
    <button
      type="button"
      role="radio"
      data-testid={testId}
      aria-checked={selected}
      onClick={onClick}
      className={wizardToggleSegmentClass(selected)}
    >
      {label}
    </button>
  );
}