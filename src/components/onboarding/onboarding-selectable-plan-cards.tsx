'use client';

import { Check } from 'lucide-react';
import { useMemo, useState } from 'react';
import {
  buildOnboardingSelectablePlanCards,
  type OnboardingPricingPlanCard,
} from '@/lib/onboarding/onboarding-pricing-plans';
import type { AiPlanId } from '@/config/ai-allowances';
import type { BillingInterval } from '@/config/billing-checkout';
import { onboardingPlanToken } from '@/lib/onboarding/onboarding-plan-selection';
import { PlanBillingIntervalToggle } from '@/components/billing/plan-billing-interval-toggle';
import { uiString } from '@/lib/i18n/onboarding-ui';
import { wizardRadioCardClass } from '@/lib/onboarding/wizard-selectable-option';
import { cn } from '@/lib/utils';

export function OnboardingSelectablePlanCards({
  language,
  plans: plansOverride,
  lead: leadOverride,
  selectedPlanId,
  billingInterval,
  onBillingIntervalChange,
  disabled,
  onSelectPlan,
  className,
}: {
  language?: string;
  plans?: OnboardingPricingPlanCard[];
  lead?: string;
  selectedPlanId?: AiPlanId;
  billingInterval?: BillingInterval;
  onBillingIntervalChange?: (interval: BillingInterval) => void;
  disabled?: boolean;
  onSelectPlan: (token: string, planId: AiPlanId, title: string, interval: BillingInterval) => void;
  className?: string;
}) {
  const lang = language || 'en';
  const [internalInterval, setInternalInterval] = useState<BillingInterval>(
    billingInterval ?? 'monthly'
  );
  const interval =
    billingInterval !== undefined && onBillingIntervalChange
      ? billingInterval
      : internalInterval;
  const handleIntervalChange = (next: BillingInterval) => {
    if (billingInterval === undefined || !onBillingIntervalChange) {
      setInternalInterval(next);
    }
    onBillingIntervalChange?.(next);
  };
  const built = useMemo(
    () => buildOnboardingSelectablePlanCards(lang, interval),
    [lang, interval]
  );
  const lead = leadOverride ?? built.lead;
  const plans = plansOverride ?? built.plans;
  const selectCta = uiString(lang, 'planCardSelectCta');

  return (
    <div
      data-testid="onboarding-selectable-plans"
      className={cn('mt-3 w-full min-w-0 max-w-full space-y-2', className)}
      role="radiogroup"
      aria-label={lead}
    >
      <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
        <p className="min-w-0 text-xs font-medium leading-snug text-[var(--foreground)] [overflow-wrap:anywhere]">
          {lead}
        </p>
        <PlanBillingIntervalToggle
          value={interval}
          onChange={handleIntervalChange}
          lang={lang}
          className="sm:shrink-0"
        />
      </div>
      <ul className="space-y-2" role="list">
        {plans.map((plan) => {
          const selected = selectedPlanId === plan.id;
          return (
            <li key={plan.id}>
              <button
                type="button"
                role="radio"
                data-testid={`onboarding-plan-card-${plan.id}`}
                disabled={disabled}
                aria-checked={selected}
                onClick={() =>
                  onSelectPlan(onboardingPlanToken(plan.id), plan.id, plan.title, interval)
                }
                className={cn(
                  wizardRadioCardClass(selected, disabled),
                  'group surface-card px-3 py-3'
                )}
              >
                {selected ? (
                  <span
                    className="absolute right-3 top-3 flex h-6 w-6 items-center justify-center rounded-full bg-[var(--accent)] text-[var(--background)] shadow-sm"
                    aria-hidden
                  >
                    <Check className="h-3.5 w-3.5" strokeWidth={3} />
                  </span>
                ) : null}
                <p className="min-w-0 pr-8 text-sm font-semibold text-[var(--foreground)] [overflow-wrap:anywhere]">
                  {plan.title}
                </p>
                <ul className="mt-1.5 space-y-1 text-xs leading-relaxed text-[var(--muted)]">
                  {plan.lines.map((line) => (
                    <li key={line} className="flex min-w-0 gap-1.5">
                      <span aria-hidden className="shrink-0 text-[var(--accent)]">
                        •
                      </span>
                      <span className="min-w-0 [overflow-wrap:anywhere]">{line}</span>
                    </li>
                  ))}
                </ul>
                <span
                  className={cn(
                    'mt-3 inline-flex min-h-11 items-center rounded-lg border border-[var(--border)] px-3 text-xs font-semibold',
                    selected
                      ? 'border-[var(--accent)] bg-[var(--surface)] text-[var(--foreground)]'
                      : 'bg-[var(--surface-elevated)] text-[var(--foreground)] group-hover:border-[var(--accent)] group-active:border-[var(--accent)] group-active:bg-[var(--accent-soft)]'
                  )}
                >
                  {selectCta}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}