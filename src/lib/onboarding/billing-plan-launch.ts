import type { AiPlanId } from '@/config/ai-allowances';
import type { OnboardingState } from './types';
import { isNewsSite } from './onboarding-news';

const PLAN_RANK: Record<AiPlanId, number> = {
  free: 0,
  start: 1,
  grow: 2,
  business: 3,
  news: 4,
};

/** Billing tier persisted on site-config at launch (from news type + paid plan picks). */
export function billingPlanIdForLaunch(state: OnboardingState): AiPlanId {
  if (isNewsSite(state)) return 'news';
  let best: AiPlanId = 'free';
  const bump = (id?: AiPlanId) => {
    if (id && PLAN_RANK[id] > PLAN_RANK[best]) best = id;
  };
  bump(state.billingPlanId);
  for (const sel of state.paidExtrasSelections || []) {
    bump(sel.planId as AiPlanId | undefined);
  }
  return best;
}