import { NextResponse } from 'next/server';
import {
  AI_CREDIT_PACKS,
  AI_PLANS,
  type AiPlanId,
} from '@/config/ai-allowances';
import {
  aiUsageStatus,
  aiUsageStatusFromSnapshot,
  getCompanyAiUsage,
} from '@/lib/server/ai-usage-store';
import { assertCanMutateSite } from '@/lib/server/onboarding-guard';
import { PublishAuthError } from '@/lib/server/publish-auth';
import { mockApiEnabled, mockBackend } from '@/lib/server/mock-backend';
import { ownerRouteErrorResponse } from '@/lib/server/owner-route-response';
import {
  aiUsageBackendEnabled,
  backendGetAiUsageSnapshot,
} from '@/lib/server/ai-usage-backend';
import { isAiAllowanceError, aiAllowanceResponse } from '@/lib/server/ai-usage-guard';
import { planPublicLabel } from '@/config/plan-display';
import { backendGetBillingPlan } from '@/lib/server/billing-plan-backend';

export async function GET(request: Request) {
  try {
    const { owner } = await assertCanMutateSite(request);
    if (!owner) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    const auth = { accessToken: owner.accessToken, companyId: owner.companyId };

    const billing =
      mockApiEnabled() || aiUsageBackendEnabled()
        ? await backendGetBillingPlan(auth).catch(() => null)
        : null;

    if (aiUsageBackendEnabled() && !mockApiEnabled()) {
      const snap = await backendGetAiUsageSnapshot(auth);
      const status = aiUsageStatusFromSnapshot(owner.companyId, snap);
      const planId = billing?.plan_id ?? status.planId;
      const plan = AI_PLANS[planId];
      const statusMerged = { ...status, planId };
      return NextResponse.json({
        ...statusMerged,
        planLabel: planPublicLabel(planId),
        planPriceZar: plan.priceZar,
        billingPlan: billing,
        plans: Object.values(AI_PLANS),
        creditPacks: AI_CREDIT_PACKS,
      });
    }

    const usage = await getCompanyAiUsage(owner.companyId, auth);
    const planId =
      (mockApiEnabled() ? mockBackend.billingPlanGet(owner.companyId).plan_id : null) ??
      billing?.plan_id ??
      usage.planId;
    const status = aiUsageStatus({ ...usage, planId });
    const plan = AI_PLANS[planId];
    return NextResponse.json({
      ...status,
      planLabel: planPublicLabel(planId),
      planPriceZar: plan.priceZar,
      billingPlan: mockApiEnabled()
        ? mockBackend.billingPlanGet(owner.companyId)
        : billing,
      plans: Object.values(AI_PLANS),
      creditPacks: AI_CREDIT_PACKS,
    });
  } catch (err) {
    if (isAiAllowanceError(err)) {
      return aiAllowanceResponse(err);
    }
    if (err instanceof PublishAuthError) {
      return ownerRouteErrorResponse(err, {
        status: err.status,
        code: 'owner_auth_failed',
        userMessage: err.message,
      });
    }
    return ownerRouteErrorResponse(err, {
      status: 500,
      code: 'ai_usage_load_failed',
      userMessage: 'Failed to load usage',
    });
  }
}

/** Mock QA only — seed exhausted or healthy usage */
export async function PATCH(request: Request) {
  if (!mockApiEnabled()) {
    return NextResponse.json({ error: 'Not available' }, { status: 404 });
  }
  const { owner } = await assertCanMutateSite(request).catch(() => ({ owner: null }));
  if (!owner) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const body = (await request.json()) as {
    monthlyUsed?: number;
    creditBalance?: number;
    planId?: AiPlanId;
  };
  const usage = mockBackend.aiUsageSeed(owner.companyId, body);
  return NextResponse.json(aiUsageStatus(usage));
}

/** @deprecated Use POST /api/owner/plan-checkout for site plan upgrades. */
export async function POST() {
  return NextResponse.json(
    {
      error:
        'Site plan checkout uses POST /api/owner/plan-checkout (Yoco). AI credit packs use POST /api/owner/ai-credits/checkout.',
    },
    { status: 410 }
  );
}