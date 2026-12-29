'use client';

import { useState } from 'react';
import type { OnboardingState } from '@/lib/onboarding/types';
import type { AiPlanId } from '@/config/ai-allowances';
import { planCheckoutEligible, planCheckoutPriceBreakdown } from '@/config/billing-checkout';
import { formatPlanPriceLine, planPublicLabelLocalized } from '@/config/plan-display';
import { PlanCheckoutPriceBreakdown } from '@/components/billing/plan-checkout-price-breakdown';
import { hostLabelForPlanCheckout } from '@/lib/billing/plan-checkout-domain';
import { PlanBillingIntervalToggle } from '@/components/billing/plan-billing-interval-toggle';
import { startOwnerPlanCheckout } from '@/lib/client/plan-checkout-client';
import { Button } from '@/components/ui/button';
import { uiString } from '@/lib/i18n/onboarding-ui';
import { asScriptedChatLang } from '@/lib/i18n/scripted-chat-lang';

export function OnboardingPlanCheckoutCta({
  lang,
  state,
  onIntervalChange,
}: {
  lang: string;
  state: OnboardingState;
  onIntervalChange: (interval: import('@/config/billing-checkout').BillingInterval) => void;
}) {
  const planId = (state.billingPlanId ?? 'free') as AiPlanId;
  const interval = state.billingPlanInterval ?? 'monthly';
  const scripted = asScriptedChatLang(lang);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!planCheckoutEligible(planId) || state.billingPlanCheckoutCompleted) return null;

  const domain =
    state.requestedCustomDomain && state.customDomainTld
      ? {
          domain: hostLabelForPlanCheckout(
            state.requestedCustomDomain,
            state.customDomainTld
          ),
          tld: state.customDomainTld,
        }
      : undefined;

  return (
    <div
      data-testid="onboarding-plan-checkout-cta"
      className="space-y-3 rounded-xl border border-indigo-200 bg-indigo-50/80 p-4 dark:border-indigo-800 dark:bg-indigo-950/30"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm font-medium text-[var(--foreground)]">
          {uiString(scripted, 'planCheckoutTitle').replace(
            '{plan}',
            formatPlanPriceLine(planId, interval, scripted)
          )}
        </p>
        <PlanBillingIntervalToggle
          value={interval}
          onChange={(next) => onIntervalChange(next)}
          lang={scripted}
        />
      </div>
      <PlanCheckoutPriceBreakdown planId={planId} interval={interval} lang={lang} />
      <p className="text-xs text-[var(--muted)]">
        {uiString(scripted, 'planCheckoutYocoHint').replace(
          '{plan}',
          planPublicLabelLocalized(planId, scripted)
        )}
      </p>
      {error ? (
        <p className="text-xs text-red-600 dark:text-red-400" role="alert">
          {error}
        </p>
      ) : null}
      <Button
        type="button"
        size="sm"
        data-testid="onboarding-plan-pay-yoco"
        disabled={busy || !state.accessToken}
        onClick={() => {
          setBusy(true);
          setError(null);
          void startOwnerPlanCheckout({ planId, interval, domain })
            .then((result) => {
              const expected = planCheckoutPriceBreakdown(planId, interval);
              if (
                typeof result.plan_recurring_zar === 'number' &&
                result.plan_recurring_zar !== expected.plan_recurring_zar
              ) {
                throw new Error(
                  `Backend returned ${result.plan_recurring_zar} for recurring plan price; expected ${expected.plan_recurring_zar}.`
                );
              }
              if (
                typeof result.setup_fee_zar === 'number' &&
                result.setup_fee_zar !== expected.setup_fee_zar
              ) {
                throw new Error(
                  `Backend returned ${result.setup_fee_zar} for setup fee; expected ${expected.setup_fee_zar}.`
                );
              }
              window.location.href = result.redirect_url;
            })
            .catch((e) => {
              setError(e instanceof Error ? e.message : 'Checkout failed');
            })
            .finally(() => setBusy(false));
        }}
      >
        {uiString(scripted, 'planCheckoutPayButton')}
      </Button>
      {!state.accessToken ? (
        <p className="text-xs text-amber-800 dark:text-amber-200">
          {uiString(scripted, 'planCheckoutNeedAccount')}
        </p>
      ) : null}
    </div>
  );
}