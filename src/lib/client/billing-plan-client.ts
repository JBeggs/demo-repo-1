import type { AiPlanId } from '@/config/ai-allowances';
import type { BillingInterval } from '@/config/billing-checkout';
import { ownerFetch } from '@/lib/owner/owner-fetch';
import type { OnboardingClientDebugError } from '@/lib/onboarding/onboarding-debug-types';

export type OwnerBillingPlan = {
  plan_id: AiPlanId | null;
  interval: BillingInterval | null;
  paid_until: string | null;
  pending_checkout: {
    plan_id: AiPlanId;
    interval: BillingInterval;
    checkout_id: string;
  } | null;
  showDebugErrors?: boolean;
};

export class OwnerBillingPlanFetchError extends Error {
  readonly showDebugErrors?: boolean;
  readonly debugError?: OnboardingClientDebugError;

  constructor(
    userMessage: string,
    meta?: { showDebugErrors?: boolean; debugError?: OnboardingClientDebugError }
  ) {
    super(userMessage);
    this.name = 'OwnerBillingPlanFetchError';
    this.showDebugErrors = meta?.showDebugErrors;
    this.debugError = meta?.debugError;
  }
}

export async function fetchOwnerBillingPlan(checkoutId?: string): Promise<OwnerBillingPlan> {
  const qs = checkoutId ? `?checkout_id=${encodeURIComponent(checkoutId)}` : '';
  const res = await ownerFetch(`/api/owner/billing/plan${qs}`);
  const data = (await res.json()) as OwnerBillingPlan & {
    error?: string;
    showDebugErrors?: boolean;
    debugError?: OnboardingClientDebugError;
  };
  if (!res.ok) {
    throw new OwnerBillingPlanFetchError(data.error || 'Failed to load billing plan', {
      showDebugErrors: data.showDebugErrors,
      debugError: data.debugError,
    });
  }
  return data;
}