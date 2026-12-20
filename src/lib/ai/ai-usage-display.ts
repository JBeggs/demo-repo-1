import type { AiPlanId } from '@/config/ai-allowances';

export type AiUsageRingTone = 'green' | 'amber' | 'red';

export type AiUsageRingModel = {
  monthlyUsed: number;
  monthlyLimit: number;
  creditBalance: number;
  periodKey: string;
  planId: AiPlanId;
  scope: 'onboarding' | 'company';
};

export function aiUsageRingTone(used: number, limit: number): AiUsageRingTone {
  if (limit <= 0) return 'green';
  if (used >= limit) return 'red';
  if (used / limit >= 0.8) return 'amber';
  return 'green';
}

export function aiUsageRingFraction(used: number, limit: number): number {
  if (limit <= 0) return 0;
  return Math.min(1, Math.max(0, used / limit));
}

/** First day of next calendar month (UTC), for allowance reset copy. */
export function aiUsagePeriodResetDate(periodKey: string): Date | null {
  const match = /^(\d{4})-(\d{2})$/.exec(periodKey);
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  if (month < 1 || month > 12) return null;
  return new Date(Date.UTC(year, month, 1));
}

export function formatAiUsageCountLabel(used: number, limit: number): string {
  return `${used} / ${limit} AI edits`;
}