/**
 * Single source of truth for AI edit allowances and credit pack pricing (ZAR).
 * Adjust limits and packs here — owner UI and server enforcement read from this file.
 */

export type AiPlanId = 'free' | 'start' | 'grow' | 'business' | 'news';

export type AiPlanDefinition = {
  id: AiPlanId;
  label: string;
  monthlyEdits: number;
  /** Display / marketing price (ZAR per month). Checkout for plan upgrades is backend-owned. */
  priceZar: number;
  description: string;
};

export type AiCreditPack = {
  id: string;
  credits: number;
  priceZar: number;
  label: string;
};

export const AI_PLANS: Record<AiPlanId, AiPlanDefinition> = {
  free: {
    id: 'free',
    label: 'Free',
    monthlyEdits: 10,
    priceZar: 0,
    description: 'Trial — 10 AI edits per month',
  },
  start: {
    id: 'start',
    label: 'Start',
    monthlyEdits: 50,
    priceZar: 99,
    description: '50 AI edits per month',
  },
  grow: {
    id: 'grow',
    label: 'Grow',
    monthlyEdits: 200,
    priceZar: 249,
    description: '200 AI edits per month',
  },
  business: {
    id: 'business',
    label: 'Business',
    monthlyEdits: 1000,
    priceZar: 449,
    description: 'Fair use — 1,000 AI edits per month (soft cap)',
  },
  news: {
    id: 'news',
    label: 'News',
    monthlyEdits: 2500,
    priceZar: 1298,
    description: 'News & magazine sites — 2,500 AI edits/month (writing, images, social posts)',
  },
};

export const AI_CREDIT_PACKS: AiCreditPack[] = [
  { id: 'credits_100', credits: 100, priceZar: 49, label: '100 credits' },
  { id: 'credits_500', credits: 500, priceZar: 199, label: '500 credits' },
];

export const DEFAULT_AI_PLAN_ID: AiPlanId = 'free';

export function getCreditPack(packId: string): AiCreditPack | undefined {
  return AI_CREDIT_PACKS.find((p) => p.id === packId);
}

export function planMonthlyLimit(planId: AiPlanId): number {
  return AI_PLANS[planId]?.monthlyEdits ?? AI_PLANS.free.monthlyEdits;
}