'use client';

import {
  buildOnboardingPricingPlanCards,
  type OnboardingPricingPlanCard,
} from '@/lib/onboarding/onboarding-pricing-plans';
import { cn } from '@/lib/utils';

export function OnboardingPricingPlanCards({
  language,
  plans: plansOverride,
  lead: leadOverride,
  className,
}: {
  language?: string;
  plans?: OnboardingPricingPlanCard[];
  lead?: string;
  className?: string;
}) {
  const built = buildOnboardingPricingPlanCards(language);
  const lead = leadOverride ?? built.lead;
  const plans = plansOverride ?? built.plans;

  return (
    <div
      className={cn('mt-3 space-y-2', className)}
      data-testid="onboarding-pricing-plans"
    >
      <p className="text-xs font-medium leading-snug text-indigo-900/90 dark:text-indigo-100/90">
        {lead}
      </p>
      <ul className="space-y-2">
        {plans.map((plan) => (
          <li
            key={plan.id}
            className="surface-card rounded-xl px-3 py-2.5"
          >
            <p className="text-sm font-semibold text-[var(--foreground)]">{plan.title}</p>
            <ul className="mt-1.5 space-y-1 text-xs leading-relaxed text-[var(--muted)]">
              {plan.lines.map((line) => (
                <li key={line} className="flex gap-1.5">
                  <span aria-hidden className="text-indigo-500">
                    •
                  </span>
                  <span>{line}</span>
                </li>
              ))}
            </ul>
          </li>
        ))}
      </ul>
    </div>
  );
}