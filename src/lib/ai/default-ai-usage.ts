import { AI_PLANS } from '@/config/ai-allowances';
import type { AiUsageRingModel } from './ai-usage-display';

/** Shown when allowance API is unavailable (e.g. pre-registration onboarding). */
export function defaultOnboardingAiUsage(): AiUsageRingModel {
  const periodKey = new Date().toISOString().slice(0, 7);
  return {
    scope: 'onboarding',
    monthlyUsed: 0,
    monthlyLimit: AI_PLANS.free.monthlyEdits,
    creditBalance: 0,
    periodKey,
    planId: 'free',
  };
}