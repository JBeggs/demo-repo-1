import type { AiPlanId } from './ai-allowances';
import { AI_PLANS } from './ai-allowances';

/** Dormant PayFast paths remain in code but must not appear in UI when false. */
export const PAYFAST_GATEWAY_ENABLED = false;

export const PLATFORM_CARD_GATEWAY = 'yoco' as const;

export type BillingInterval = 'monthly' | 'annual';

/** Annual = 10× monthly (two months free). */
export const ANNUAL_PRICE_MULTIPLIER = 10;

/** Once-off setup fee on paid plans (ZAR). Free plan: R0. */
export const SETUP_FEE_ZAR = 1000;

/** Annual billing discount applied to the once-off setup fee. */
export const SETUP_FEE_ANNUAL_DISCOUNT_PERCENT = 20;

/** Setup fee when billing interval is annual (20% off R1 000). */
export const SETUP_FEE_ANNUAL_ZAR = 800;

const PAID_PLANS: AiPlanId[] = ['start', 'grow', 'business', 'news'];

export function setupFeeZarForPlan(planId: AiPlanId, interval: BillingInterval): number {
  if (planId === 'free') return 0;
  if (!PAID_PLANS.includes(planId)) return 0;
  return interval === 'annual' ? SETUP_FEE_ANNUAL_ZAR : SETUP_FEE_ZAR;
}

export function planAnnualPriceZar(planId: AiPlanId): number {
  const monthly = AI_PLANS[planId]?.priceZar ?? 0;
  if (!monthly) return 0;
  return monthly * ANNUAL_PRICE_MULTIPLIER;
}

export function planPriceZarForInterval(planId: AiPlanId, interval: BillingInterval): number {
  if (planId === 'free') return 0;
  return interval === 'annual' ? planAnnualPriceZar(planId) : AI_PLANS[planId].priceZar;
}

export type PlanCheckoutPriceBreakdown = {
  plan_id: AiPlanId;
  interval: BillingInterval;
  plan_recurring_zar: number;
  setup_fee_zar: number;
};

/** Display quote for plan checkout — server prices at POST /api/v1/billing/plan-checkout/. */
export function planCheckoutPriceBreakdown(
  planId: AiPlanId,
  interval: BillingInterval
): PlanCheckoutPriceBreakdown {
  return {
    plan_id: planId,
    interval,
    plan_recurring_zar: planPriceZarForInterval(planId, interval),
    setup_fee_zar: setupFeeZarForPlan(planId, interval),
  };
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

export type PlanCheckoutQuoteFields = {
  plan_recurring_zar?: number;
  setup_fee_zar?: number;
};