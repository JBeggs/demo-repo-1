import { NextResponse } from 'next/server';
import { assertCanMutateSite } from '@/lib/server/onboarding-guard';
import { PublishAuthError } from '@/lib/server/publish-auth';
import { ownerRouteErrorResponse } from '@/lib/server/owner-route-response';
import { backendGetBillingPlan } from '@/lib/server/billing-plan-backend';
import { mockApiEnabled } from '@/lib/server/mock-backend';
import { onboardingClientMetaOnly } from '@/lib/server/onboarding-api-response';

export async function GET(request: Request) {
  try {
    const { owner } = await assertCanMutateSite(request);
    if (!owner) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    const url = new URL(request.url);
    const checkoutId = url.searchParams.get('checkout_id')?.trim() || undefined;
    if (checkoutId && !mockApiEnabled()) {
      // Real backend applies webhook asynchronously; checkout_id hint is mock-only.
    }
    const auth = { accessToken: owner.accessToken, companyId: owner.companyId };
    const snapshot = await backendGetBillingPlan(auth, {
      checkoutId: mockApiEnabled() ? checkoutId : undefined,
    });
    return NextResponse.json({ ...snapshot, ...onboardingClientMetaOnly() });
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
      code: 'billing_plan_load_failed',
      userMessage: 'Failed to load billing plan',
    });
  }
}