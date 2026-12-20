import type { AiPlanId } from './ai-allowances';
import { AI_PLANS } from './ai-allowances';

/** Dormant PayFast paths remain in code but must not appear in UI when false. */
export const PAYFAST_GATEWAY_ENABLED = false;

export const PLATFORM_CARD_GATEWAY = 'yoco' as const;

export type BillingInterval = 'monthly' | 'annual';

/** Annual = 10× monthly (two months free). */
export const ANNUAL_PRICE_MULTIPLIER = 10;

const PAID_PLANS: AiPlanId[] = ['start', 'grow', 'business', 'news'];

export function planAnnualPriceZar(planId: AiPlanId): number {
  const monthly = AI_PLANS[planId]?.priceZar ?? 0;
  if (!monthly) return 0;
  return monthly * ANNUAL_PRICE_MULTIPLIER;
}

export function planPriceZarForInterval(planId: AiPlanId, interval: BillingInterval): number {
  if (planId === 'free') return 0;
  return interval === 'annual' ? planAnnualPriceZar(planId) : AI_PLANS[planId].priceZar;
}

export function planCheckoutEligible(planId: AiPlanId): boolean {
  return PAID_PLANS.includes(planId);
}

/** Sent to POST /api/v1/billing/plan-checkout/ — server prices the domain. */
export type PlanCheckoutDomainPayload = {
  domain: string;
  tld: string;
};

export type PlanCheckoutRequestBody = {
  plan_id: AiPlanId;
  interval: BillingInterval;
  domain?: PlanCheckoutDomainPayload;
};