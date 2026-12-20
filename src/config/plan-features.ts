import type { AiPlanId } from './ai-allowances';
import { AI_PLANS } from './ai-allowances';
import { PAYFAST_GATEWAY_ENABLED } from './billing-checkout';
import { SITE_RESET_FEE_ZAR, SITE_RESET_PRICING_COPY } from './site-reset';

export { SITE_RESET_FEE_ZAR, SITE_RESET_PRICING_COPY };

/** Site capability limits Jody agreed (onboarding + storefront gates). */
export type PlanFeatureSet = {
  label: string;
  priceZarMonthly: number;
  maxSites: number;
  maxProducts: number;
  customDomain: boolean;
  onlineCheckout: boolean;
  /** Yoco card checkout (only active gateway in product UI). */
  yocoIncluded: boolean;
  /** Dormant when PAYFAST_GATEWAY_ENABLED is false. */
  payfastIncluded: boolean;
  courierGuyShipping: boolean;
  newsletter: boolean;
  bookings: boolean;
  proposed?: boolean;
};

export const PLAN_FEATURES: Record<AiPlanId, PlanFeatureSet> = {
  free: {
    label: AI_PLANS.free.label,
    priceZarMonthly: 0,
    maxSites: 1,
    maxProducts: 10,
    customDomain: false,
    onlineCheckout: false,
    yocoIncluded: false,
    payfastIncluded: false,
    courierGuyShipping: false,
    newsletter: true,
    bookings: false,
  },
  start: {
    label: AI_PLANS.start.label,
    priceZarMonthly: AI_PLANS.start.priceZar,
    maxSites: 1,
    maxProducts: 50,
    customDomain: true,
    onlineCheckout: true,
    yocoIncluded: true,
    payfastIncluded: true,
    courierGuyShipping: false,
    newsletter: true,
    bookings: false,
  },
  grow: {
    label: AI_PLANS.grow.label,
    priceZarMonthly: AI_PLANS.grow.priceZar,
    maxSites: 1,
    maxProducts: 300,
    customDomain: true,
    onlineCheckout: true,
    yocoIncluded: true,
    payfastIncluded: true,
    courierGuyShipping: true,
    newsletter: true,
    bookings: true,
  },
  business: {
    label: AI_PLANS.business.label,
    priceZarMonthly: AI_PLANS.business.priceZar,
    maxSites: 1,
    maxProducts: 2000,
    customDomain: true,
    onlineCheckout: true,
    yocoIncluded: true,
    payfastIncluded: true,
    courierGuyShipping: true,
    newsletter: true,
    bookings: true,
  },
  news: {
    label: AI_PLANS.news.label,
    priceZarMonthly: AI_PLANS.news.priceZar,
    maxSites: 1,
    maxProducts: 500,
    customDomain: true,
    onlineCheckout: true,
    yocoIncluded: true,
    payfastIncluded: true,
    courierGuyShipping: true,
    newsletter: true,
    bookings: true,
  },
};

export function planFeatures(planId: AiPlanId): PlanFeatureSet {
  return PLAN_FEATURES[planId] ?? PLAN_FEATURES.free;
}

export function checkoutEnabledForPlan(planId: AiPlanId): boolean {
  return planFeatures(planId).onlineCheckout;
}

export function paymentProvidersForPlan(planId: AiPlanId): ('cash' | 'yoco' | 'payfast')[] {
  const f = planFeatures(planId);
  const providers: ('cash' | 'yoco' | 'payfast')[] = [];
  if (f.onlineCheckout) {
    if (f.yocoIncluded) providers.push('yoco');
    if (PAYFAST_GATEWAY_ENABLED && f.payfastIncluded) providers.push('payfast');
  }
  providers.push('cash');
  return [...new Set(providers)];
}