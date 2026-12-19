import { AI_PLANS, type AiPlanId } from './ai-allowances';
import { ANNUAL_PRICE_MULTIPLIER, planPriceZarForInterval } from './billing-checkout';
import { customerDomainPriceZarPerYear } from './domain-pricing';
import { PLAN_FEATURES } from './plan-features';

/**
 * Prices shown in the first-visit walkthrough and on /how-pricing-works.
 * Plan prices, allowances and limits come from ai-allowances / plan-features / domain-pricing
 * (the same sources as the wizard plan cards). The hosting fee is the one new number:
 * change it here only.
 */

/** Monthly hosting fee that keeps a Free site online (ZAR). Paid plans include hosting. */
export const HOSTING_FEE_ZAR_MONTHLY = 49;

/** Yearly hosting fee: same 10× rule as the paid plans (two months free). */
export const HOSTING_FEE_ZAR_ANNUAL = HOSTING_FEE_ZAR_MONTHLY * ANNUAL_PRICE_MULTIPLIER;

/** Plans the walkthrough explains (Business stays in the wizard's full plan list). */
export const WALKTHROUGH_PLAN_IDS = ['free', 'start', 'grow', 'news'] as const satisfies readonly AiPlanId[];
export type WalkthroughPlanId = (typeof WALKTHROUGH_PLAN_IDS)[number];

/** Cheapest own-domain price the walkthrough mentions (.co.za, ZAR per year). */
export const WALKTHROUGH_DOMAIN_TLD = 'co.za';

export function walkthroughDomainPriceZarPerYear(): number {
  const price = customerDomainPriceZarPerYear(WALKTHROUGH_DOMAIN_TLD);
  if (price === null) {
    throw new Error(`walkthrough-pricing: no domain price configured for .${WALKTHROUGH_DOMAIN_TLD}`);
  }
  return price;
}

export type WalkthroughPlanFacts = {
  id: WalkthroughPlanId;
  monthlyZar: number;
  annualZar: number;
  maxProducts: number;
  monthlyAiEdits: number;
  ownDomain: boolean;
  cardCheckout: boolean;
  courierAndBookings: boolean;
  newsSite: boolean;
  hostingIncluded: boolean;
};

export function walkthroughPlanFacts(id: WalkthroughPlanId): WalkthroughPlanFacts {
  const f = PLAN_FEATURES[id];
  return {
    id,
    monthlyZar: planPriceZarForInterval(id, 'monthly'),
    annualZar: planPriceZarForInterval(id, 'annual'),
    maxProducts: f.maxProducts,
    monthlyAiEdits: AI_PLANS[id].monthlyEdits,
    ownDomain: f.customDomain,
    cardCheckout: f.onlineCheckout,
    courierAndBookings: f.courierGuyShipping && f.bookings,
    newsSite: id === 'news',
    hostingIncluded: id !== 'free',
  };
}

export type WalkthroughBill = {
  planMonthlyZar: number;
  hostingMonthlyZar: number;
  totalMonthlyZar: number;
  totalAnnualZar: number;
};

/** Estimate shown in the bill panel: plan + hosting (Free only). */
export function walkthroughMonthlyBill(id: WalkthroughPlanId): WalkthroughBill {
  const facts = walkthroughPlanFacts(id);
  const hostingMonthlyZar = facts.hostingIncluded ? 0 : HOSTING_FEE_ZAR_MONTHLY;
  const hostingAnnualZar = facts.hostingIncluded ? 0 : HOSTING_FEE_ZAR_ANNUAL;
  return {
    planMonthlyZar: facts.monthlyZar,
    hostingMonthlyZar,
    totalMonthlyZar: facts.monthlyZar + hostingMonthlyZar,
    totalAnnualZar: facts.annualZar + hostingAnnualZar,
  };
}
