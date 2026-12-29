import type { AiPlanId } from '@/config/ai-allowances';
import type { BillingInterval } from '@/config/billing-checkout';
import { ownerFetch } from '@/lib/owner/owner-fetch';

export type OwnerPlanCheckoutResult = {
  redirect_url: string;
  checkout_id: string;
  plan_amount_zar: number;
  setup_fee_zar: number;
  setup_fee_already_paid: boolean;
};

export async function startOwnerPlanCheckout(input: {
  planId: AiPlanId;
  interval: BillingInterval;
  domain?: { domain: string; tld: string };
}): Promise<OwnerPlanCheckoutResult> {
  const res = await ownerFetch('/api/owner/plan-checkout', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      planId: input.planId,
      interval: input.interval,
      domain: input.domain,
    }),
  });
  const data = (await res.json()) as {
    redirect_url?: string;
    checkout_id?: string;
    plan_amount_zar?: number;
    setup_fee_zar?: number;
    setup_fee_already_paid?: boolean;
    error?: string;
  };
  if (!res.ok || !data.redirect_url || !data.checkout_id) {
    throw new Error(data.error || 'Plan checkout failed');
  }
  if (typeof data.plan_amount_zar !== 'number' || typeof data.setup_fee_zar !== 'number') {
    throw new Error('Plan checkout response missing plan_amount_zar or setup_fee_zar');
  }
  return {
    redirect_url: data.redirect_url,
    checkout_id: data.checkout_id,
    plan_amount_zar: data.plan_amount_zar,
    setup_fee_zar: data.setup_fee_zar,
    setup_fee_already_paid: data.setup_fee_already_paid === true,
  };
}