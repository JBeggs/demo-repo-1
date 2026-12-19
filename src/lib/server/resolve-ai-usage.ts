import { AI_PLANS } from '@/config/ai-allowances';
import { mockApiEnabled } from './mock-backend';
import {
  aiUsageBackendEnabled,
  backendGetAiUsageSnapshot,
  type OwnerAiAuth,
} from './ai-usage-backend';
import {
  aiUsageStatus,
  aiUsageStatusFromSnapshot,
  getCompanyAiUsage,
} from './ai-usage-store';
import { onboardingBrandImageAllowanceStatus } from './onboarding-ai-usage-status';
import type { AiUsageRingModel } from '@/lib/ai/ai-usage-display';
import { assertVercelAiUsageBackend } from './serverless-persistence';

async function ownerFromRequest(request: Request): Promise<OwnerAiAuth | null> {
  const authorization = request.headers.get('authorization');
  const companyId = request.headers.get('x-company-id');
  if (!authorization?.startsWith('Bearer ') || !companyId) return null;
  return { accessToken: authorization.slice(7), companyId };
}

export async function resolveAiUsageForRequest(
  request: Request
): Promise<AiUsageRingModel & { planLabel: string }> {
  assertVercelAiUsageBackend();
  const owner = await ownerFromRequest(request);

  if (owner) {
    if (aiUsageBackendEnabled() && !mockApiEnabled()) {
      const snap = await backendGetAiUsageSnapshot(owner);
      const status = aiUsageStatusFromSnapshot(owner.companyId, snap);
      const plan = AI_PLANS[status.planId];
      return {
        scope: 'company',
        monthlyUsed: status.monthlyUsed,
        monthlyLimit: status.monthlyLimit,
        creditBalance: status.creditBalance,
        periodKey: status.periodKey,
        planId: status.planId,
        planLabel: plan.label,
      };
    }
    const usage = await getCompanyAiUsage(owner.companyId, owner);
    const status = aiUsageStatus(usage);
    const plan = AI_PLANS[usage.planId];
    return {
      scope: 'company',
      monthlyUsed: status.monthlyUsed,
      monthlyLimit: status.monthlyLimit,
      creditBalance: status.creditBalance,
      periodKey: status.periodKey,
      planId: status.planId,
      planLabel: plan.label,
    };
  }

  const { status, planLabel, usageKey } = await onboardingBrandImageAllowanceStatus();
  void usageKey;
  return {
    scope: 'onboarding',
    monthlyUsed: status.monthlyUsed,
    monthlyLimit: status.monthlyLimit,
    creditBalance: status.creditBalance,
    periodKey: status.periodKey,
    planId: status.planId,
    planLabel,
  };
}