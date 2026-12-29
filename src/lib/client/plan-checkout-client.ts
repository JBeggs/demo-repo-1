import type { AiPlanId } from '@/config/ai-allowances';
import type { BillingInterval } from '@/config/billing-checkout';
import { ownerFetch } from '@/lib/owner/owner-fetch';

export async function startOwnerPlanCheckout(input: {
  planId: AiPlanId;
  interval: BillingInterval;
  domain?: { domain: string; tld: string };
}): Promise<{
  redirect_url: string;
  checkout_id: string;
  plan_recurring_zar?: number;
  setup_fee_zar?: number;
}> {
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
    plan_recurring_zar?: number;
    setup_fee_zar?: number;
    error?: string;
  };
  if (!res.ok || !data.redirect_url || !data.checkout_id) {
    throw new Error(data.error || 'Plan checkout failed');
  }
  return {
    redirect_url: data.redirect_url,
    checkout_id: data.checkout_id,
    plan_recurring_zar: data.plan_recurring_zar,
    setup_fee_zar: data.setup_fee_zar,
  };
}