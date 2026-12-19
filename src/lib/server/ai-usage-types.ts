import type { AiPlanId } from '@/config/ai-allowances';
import { AI_PLANS, planMonthlyLimit } from '@/config/ai-allowances';

export type CompanyAiUsage = {
  companyId: string;
  planId: AiPlanId;
  /** YYYY-MM */
  periodKey: string;
  monthlyUsed: number;
  creditBalance: number;
  /** When set (backend GET), overrides planMonthlyLimit() for display/enforcement alignment */
  monthlyAllowance?: number;
};

export type AiUsageStatus = {
  planId: AiPlanId;
  monthlyLimit: number;
  monthlyUsed: number;
  monthlyRemaining: number;
  creditBalance: number;
  totalRemaining: number;
  canConsume: boolean;
  periodKey: string;
};

export type BackendAiRefundAmounts = {
  monthly_amount: number;
  credits_amount: number;
};

export type BackendAiUsageSnapshot = {
  plan: string;
  period: string;
  used: number;
  monthly_allowance: number;
  remaining: number;
  credits: number;
  consumed_from?: string[];
  /** Amounts to pass to POST …/ai-usage/refund/ after a failed AI call (backend PR #16). */
  monthly_amount?: number;
  credits_amount?: number;
};

export function backendRefundAmountsFromConsume(
  snap: BackendAiUsageSnapshot
): BackendAiRefundAmounts {
  if (typeof snap.monthly_amount === 'number' || typeof snap.credits_amount === 'number') {
    return {
      monthly_amount: Math.max(0, snap.monthly_amount ?? 0),
      credits_amount: Math.max(0, snap.credits_amount ?? 0),
    };
  }
  const from = snap.consumed_from ?? [];
  return {
    monthly_amount: from.includes('monthly') ? 1 : 0,
    credits_amount: from.includes('credits') ? 1 : 0,
  };
}

export function isValidPlanId(id: string): id is AiPlanId {
  return id in AI_PLANS;
}

export function aiUsageStatus(usage: CompanyAiUsage): AiUsageStatus {
  const limit = usage.monthlyAllowance ?? planMonthlyLimit(usage.planId);
  const monthlyRemaining = Math.max(0, limit - usage.monthlyUsed);
  const totalRemaining = monthlyRemaining + usage.creditBalance;
  return {
    planId: usage.planId,
    monthlyLimit: limit,
    monthlyUsed: usage.monthlyUsed,
    monthlyRemaining,
    creditBalance: usage.creditBalance,
    totalRemaining,
    canConsume: totalRemaining > 0,
    periodKey: usage.periodKey,
  };
}

export function aiUsageStatusFromSnapshot(
  companyId: string,
  snap: BackendAiUsageSnapshot
): AiUsageStatus {
  const planId = isValidPlanId(snap.plan) ? snap.plan : 'free';
  const monthlyRemaining = Math.max(0, snap.monthly_allowance - snap.used);
  return {
    planId,
    monthlyLimit: snap.monthly_allowance,
    monthlyUsed: snap.used,
    monthlyRemaining,
    creditBalance: snap.credits,
    totalRemaining: snap.remaining,
    canConsume: snap.remaining > 0,
    periodKey: snap.period,
  };
}

export function companyUsageFromSnapshot(
  companyId: string,
  snap: BackendAiUsageSnapshot
): CompanyAiUsage {
  const planId = isValidPlanId(snap.plan) ? snap.plan : 'free';
  return {
    companyId,
    planId,
    periodKey: snap.period,
    monthlyUsed: snap.used,
    creditBalance: snap.credits,
    monthlyAllowance: snap.monthly_allowance,
  };
}

export class AiAllowanceExceededError extends Error {
  readonly code = 'AI_ALLOWANCE_EXCEEDED';
  readonly status: AiUsageStatus;

  constructor(status: AiUsageStatus) {
    super('AI monthly allowance and credits are used up.');
    this.name = 'AiAllowanceExceededError';
    this.status = status;
  }
}

export function allowanceExceededBody(status: AiUsageStatus) {
  return {
    error: 'AI monthly allowance and credits are used up.',
    code: 'AI_ALLOWANCE_EXCEEDED',
    usage: status,
    upgradeHint:
      'Upgrade your plan (Start R99, Grow R249, Business R449) or buy a credit pack to continue.',
  };
}