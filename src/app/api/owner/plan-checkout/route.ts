import { NextResponse } from 'next/server';
import type { AiPlanId } from '@/config/ai-allowances';
import { AI_PLANS } from '@/config/ai-allowances';
import {
  type BillingInterval,
  planCheckoutEligible,
} from '@/config/billing-checkout';
import { assertCanMutateSite } from '@/lib/server/onboarding-guard';
import { PublishAuthError } from '@/lib/server/publish-auth';
import { ownerRouteErrorResponse } from '@/lib/server/owner-route-response';
import {
  backendPlanCheckout,
  hostLabelForPlanCheckout,
} from '@/lib/server/billing-plan-backend';
import { planCheckoutReturnUrls } from '@/lib/billing/plan-checkout-return-urls';
import { sitePublicOriginFromRequest } from '@/lib/server/site-public-origin';

export async function POST(request: Request) {
  try {
    const { owner } = await assertCanMutateSite(request);
    if (!owner) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    const body = (await request.json()) as {
      planId?: AiPlanId;
      plan_id?: AiPlanId;
      interval?: BillingInterval;
      domain?: { domain: string; tld: string; price_zar?: number };
    };
    const planId = body.planId || body.plan_id;
    const interval = body.interval === 'annual' ? 'annual' : 'monthly';
    if (!planId || !AI_PLANS[planId]) {
      return NextResponse.json({ error: 'Invalid plan' }, { status: 400 });
    }
    if (!planCheckoutEligible(planId)) {
      return NextResponse.json({ error: 'Plan is not available for checkout' }, { status: 400 });
    }
    const domain =
      body.domain?.domain && body.domain?.tld
        ? {
            domain: hostLabelForPlanCheckout(body.domain.domain, body.domain.tld),
            tld: body.domain.tld.trim().replace(/^\./, ''),
          }
        : undefined;

    const origin = sitePublicOriginFromRequest(request);
    const { success_url, cancel_url } = planCheckoutReturnUrls(origin);
    const result = await backendPlanCheckout(
      { accessToken: owner.accessToken, companyId: owner.companyId },
      { planId, interval, domain, success_url, cancel_url }
    );
    if (!result.ok) {
      return NextResponse.json({ error: result.error }, { status: result.status });
    }
    return NextResponse.json({
      redirect_url: result.redirect_url,
      checkout_id: result.checkout_id,
      plan_amount_zar: result.plan_amount_zar,
      setup_fee_zar: result.setup_fee_zar,
      setup_fee_already_paid: result.setup_fee_already_paid,
    });
  } catch (err) {
    if (err instanceof PublishAuthError) {
      return ownerRouteErrorResponse(err, {
        status: err.status,
        code: 'owner_auth_failed',
        userMessage: err.message,
      });
    }
    return ownerRouteErrorResponse(err, {
      status: 500,
      code: 'plan_checkout_failed',
      userMessage: 'Could not start plan checkout',
    });
  }
}