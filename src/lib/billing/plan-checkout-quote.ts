import type { PlanCheckoutPriceBreakdown } from '@/config/billing-checkout';

/** Fields returned by POST /api/v1/billing/plan-checkout/ (3pillars-backend). */
export type PlanCheckoutQuoteFromBackend = {
  plan_amount_zar: number;
  setup_fee_zar: number;
  setup_fee_already_paid: boolean;
};

export type PlanCheckoutQuoteFields = {
  plan_amount_zar?: unknown;
  setup_fee_zar?: unknown;
  setup_fee_already_paid?: unknown;
};

export function parsePlanCheckoutQuoteFields(
  data: PlanCheckoutQuoteFields
): { ok: true; quote: PlanCheckoutQuoteFromBackend } | { ok: false; error: string } {
  if (typeof data.plan_amount_zar !== 'number' || !Number.isFinite(data.plan_amount_zar)) {
    return { ok: false, error: 'Checkout response missing plan_amount_zar' };
  }
  if (typeof data.setup_fee_zar !== 'number' || !Number.isFinite(data.setup_fee_zar)) {
    return { ok: false, error: 'Checkout response missing setup_fee_zar' };
  }
  return {
    ok: true,
    quote: {
      plan_amount_zar: data.plan_amount_zar,
      setup_fee_zar: data.setup_fee_zar,
      setup_fee_already_paid: data.setup_fee_already_paid === true,
    },
  };
}

/** Returns a user-facing error message, or null when the quote matches the repo config. */
export function validatePlanCheckoutQuoteAgainstExpected(
  quote: PlanCheckoutQuoteFromBackend,
  expected: PlanCheckoutPriceBreakdown
): string | null {
  if (quote.plan_amount_zar !== expected.plan_recurring_zar) {
    return `Backend returned ${quote.plan_amount_zar} for plan amount; expected ${expected.plan_recurring_zar}.`;
  }
  if (quote.setup_fee_already_paid) {
    if (quote.setup_fee_zar !== 0) {
      return `Backend returned setup_fee_zar ${quote.setup_fee_zar} with setup_fee_already_paid true; expected 0.`;
    }
    return null;
  }
  if (quote.setup_fee_zar !== expected.setup_fee_zar) {
    return `Backend returned ${quote.setup_fee_zar} for setup fee; expected ${expected.setup_fee_zar}.`;
  }
  return null;
}

export function assertPlanCheckoutQuoteMatchesExpected(
  quote: PlanCheckoutQuoteFromBackend,
  expected: PlanCheckoutPriceBreakdown
): void {
  const message = validatePlanCheckoutQuoteAgainstExpected(quote, expected);
  if (message) throw new Error(message);
}