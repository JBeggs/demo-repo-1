'use client';

import { Loader2 } from 'lucide-react';
import { useOwnerBillingReturn } from '@/lib/client/use-owner-billing-return';
import { planPublicLabel } from '@/config/plan-display';

export function OwnerBillingReturnBanner({ onPlanApplied }: { onPlanApplied?: () => void }) {
  const { billing, error, polling, paymentCancelled } = useOwnerBillingReturn(onPlanApplied);

  if (paymentCancelled) {
    return (
      <p
        role="status"
        data-testid="owner-billing-return-cancelled"
        className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-950 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-100"
      >
        Payment cancelled. No charge was made.
      </p>
    );
  }

  if (!polling && !error && !billing?.pending_checkout) return null;

  if (error) {
    return (
      <p
        role="alert"
        data-testid="owner-billing-return-error"
        className="rounded-lg border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-900 dark:border-red-800 dark:bg-red-950/40 dark:text-red-100"
      >
        {error}
      </p>
    );
  }

  if (billing?.pending_checkout || polling) {
    const pending = billing?.pending_checkout;
    return (
      <p
        data-testid="owner-billing-return-pending"
        className="flex items-center gap-2 rounded-lg border border-indigo-200 bg-indigo-50 px-4 py-3 text-sm text-indigo-950 dark:border-indigo-800 dark:bg-indigo-950/40 dark:text-indigo-100"
      >
        <Loader2 className="h-4 w-4 shrink-0 animate-spin" aria-hidden />
        {pending
          ? `Confirming your ${planPublicLabel(pending.plan_id)} payment with Yoco…`
          : 'Confirming your payment with Yoco…'}
      </p>
    );
  }

  return null;
}