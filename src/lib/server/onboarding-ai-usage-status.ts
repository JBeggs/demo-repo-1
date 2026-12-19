import { AI_PLANS, type AiPlanId } from '@/config/ai-allowances';
import { mockApiEnabled } from './mock-backend';
import { aiUsageBackendEnabled } from './ai-usage-backend';
import { aiUsageStatus, aiUsageStatusFromSnapshot, getCompanyAiUsage } from './ai-usage-store';
import type { AiUsageStatus } from './ai-usage-types';
import { onboardingAiUsageKey, getOrCreateOnboardingAiToken } from './ai-usage-guard';
import type { BackendAiUsageSnapshot } from './ai-usage-types';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'https://3pillars.pythonanywhere.com/api';

async function fetchBackendOnboardingSnapshot(
  sessionToken: string
): Promise<BackendAiUsageSnapshot | null> {
  if (!aiUsageBackendEnabled() || mockApiEnabled()) return null;
  try {
    const res = await fetch(
      `${API_BASE_URL}/v1/onboarding/ai-usage/session/?session_token=${encodeURIComponent(sessionToken)}`,
      {
        method: 'GET',
        headers: { 'X-Onboarding-AI-Token': sessionToken },
        cache: 'no-store',
      }
    );
    if (!res.ok) return null;
    return (await res.json()) as BackendAiUsageSnapshot;
  } catch {
    return null;
  }
}

/** Allowance for brand-image start — matches `/api/ai/usage` when backend billing is on. */
export async function onboardingBrandImageAllowanceStatus(): Promise<{
  usageKey: string;
  status: AiUsageStatus;
  planLabel: string;
}> {
  await getOrCreateOnboardingAiToken();
  const usageKey = await onboardingAiUsageKey();
  const token = usageKey.startsWith('onboarding:')
    ? usageKey.slice('onboarding:'.length)
    : usageKey.startsWith('session:')
      ? usageKey.slice('session:'.length)
      : usageKey;

  const snap = await fetchBackendOnboardingSnapshot(token);
  if (snap) {
    const status = aiUsageStatusFromSnapshot('onboarding', snap);
    const plan = AI_PLANS[status.planId];
    return { usageKey, status, planLabel: plan.label };
  }

  const usage = await getCompanyAiUsage(usageKey);
  const status = aiUsageStatus(usage);
  const planId: AiPlanId = usage.planId || 'free';
  return { usageKey, status, planLabel: AI_PLANS[planId].label };
}