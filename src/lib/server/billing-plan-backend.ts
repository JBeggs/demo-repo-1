import type { AiPlanId } from '@/config/ai-allowances';
import { type BillingInterval, planCheckoutPriceBreakdown } from '@/config/billing-checkout';
import {
  parsePlanCheckoutQuoteFields,
  type PlanCheckoutQuoteFromBackend,
  validatePlanCheckoutQuoteAgainstExpected,
} from '@/lib/billing/plan-checkout-quote';
import { parseBackendErrorResponse } from './backend-api-error';
import { mockApiEnabled, mockBackend } from './mock-backend';
import { ownerFetch, type OwnerAiAuth } from './ai-usage-backend';
import { hostLabelForPlanCheckout } from '@/lib/billing/plan-checkout-domain';

export { hostLabelForPlanCheckout };

export type BillingPendingCheckout = {
  plan_id: AiPlanId;
  interval: BillingInterval;
  checkout_id: string;
};

export type BillingPlanSnapshot = {
  plan_id: AiPlanId | null;
  interval: BillingInterval | null;
  paid_until: string | null;
  pending_checkout: BillingPendingCheckout | null;
};

export type PlanCheckoutSuccess = {
  ok: true;
  redirect_url: string;
  checkout_id: string;
  plan_amount_zar: number;
  setup_fee_zar: number;
  setup_fee_already_paid: boolean;
};

export type PlanCheckoutFailure = {
  ok: false;
  status: number;
  error: string;
};

/**
 * POST /api/v1/billing/plan-checkout/
 * Body: { plan_id, interval, domain? } → { redirect_url, checkout_id }
 */
export async function backendPlanCheckout(
  auth: OwnerAiAuth,
  input: {
    planId: AiPlanId;
    interval: BillingInterval;
    domain?: { domain: string; tld: string };
    success_url: string;
    cancel_url: string;
  }
): Promise<PlanCheckoutSuccess | PlanCheckoutFailure> {
  if (mockApiEnabled()) {
    return mockBackend.billingPlanCheckout(auth.companyId, {
      plan_id: input.planId,
      interval: input.interval,
      domain: input.domain,
      success_url: input.success_url,
      cancel_url: input.cancel_url,
    });
  }

  const res = await ownerFetch('/v1/billing/plan-checkout/', auth, {
    method: 'POST',
    body: JSON.stringify({
      plan_id: input.planId,
      interval: input.interval,
      domain: input.domain,
      success_url: input.success_url,
      cancel_url: input.cancel_url,
    }),
  });
  const data = (await res.json().catch(() => ({}))) as {
    redirect_url?: string;
    checkout_id?: string;
    plan_amount_zar?: number;
    setup_fee_zar?: number;
    setup_fee_already_paid?: boolean;
    error?: string;
    detail?: string;
  };
  if (!res.ok) {
    const parsed = parseBackendErrorResponse(res.status, data);
    return { ok: false, status: res.status, error: parsed.userMessage };
  }
  const redirect = data.redirect_url?.trim();
  const checkout_id = data.checkout_id?.trim();
  if (!redirect || !checkout_id) {
    return {
      ok: false,
      status: 502,
      error: 'Checkout response missing redirect_url or checkout_id',
    };
  }
  const parsed = parsePlanCheckoutQuoteFields(data);
  if (!parsed.ok) {
    return { ok: false, status: 502, error: parsed.error };
  }
  const expected = planCheckoutPriceBreakdown(input.planId, input.interval);
  const mismatch = validatePlanCheckoutQuoteAgainstExpected(parsed.quote, expected);
  if (mismatch) {
    return { ok: false, status: 502, error: mismatch };
  }
  return checkoutSuccessFromQuote(redirect, checkout_id, parsed.quote);
}

function checkoutSuccessFromQuote(
  redirect_url: string,
  checkout_id: string,
  quote: PlanCheckoutQuoteFromBackend
): PlanCheckoutSuccess {
  return {
    ok: true,
    redirect_url,
    checkout_id,
    plan_amount_zar: quote.plan_amount_zar,
    setup_fee_zar: quote.setup_fee_zar,
    setup_fee_already_paid: quote.setup_fee_already_paid,
  };
}

/**
 * GET /api/v1/billing/plan/
 * Mock: optional checkout_id query simulates webhook completion for E2E.
 */
export async function backendGetBillingPlan(
  auth: OwnerAiAuth,
  opts?: { checkoutId?: string }
): Promise<BillingPlanSnapshot> {
  if (mockApiEnabled()) {
    return mockBackend.billingPlanGet(auth.companyId, opts?.checkoutId);
  }

  const qs = opts?.checkoutId
    ? `?checkout_id=${encodeURIComponent(opts.checkoutId)}`
    : '';
  const res = await ownerFetch(`/v1/billing/plan/${qs}`, auth, { method: 'GET' });
  const data = (await res.json().catch(() => ({}))) as BillingPlanSnapshot & {
    error?: string;
  };
  if (!res.ok) {
    throw parseBackendErrorResponse(res.status, data);
  }
  return {
    plan_id: data.plan_id ?? null,
    interval: data.interval ?? null,
    paid_until: data.paid_until ?? null,
    pending_checkout: data.pending_checkout ?? null,
  };
}