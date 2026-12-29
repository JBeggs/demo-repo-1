import type { AiPlanId } from '@/config/ai-allowances';
import { AI_PLANS } from '@/config/ai-allowances';
import { type BillingInterval } from '@/config/billing-checkout';
import { PLAN_FEATURES } from '@/config/plan-features';
import { asScriptedChatLang, type ScriptedChatLang } from '@/lib/i18n/scripted-chat-lang';
import {
  pricingPlanCardLines,
  pricingPlansChooseLead,
  pricingPlansLead,
  pricingPlanTitle,
} from '@/lib/i18n/onboarding-pricing-plans-copy';

export const PRICING_PLAN_ORDER: AiPlanId[] = ['free', 'start', 'grow', 'business', 'news'];

/** Plans owners can pick in onboarding (News is Beta). */
export const ONBOARDING_SELECTABLE_PLAN_ORDER: AiPlanId[] = [
  'free',
  'start',
  'grow',
  'business',
  'news',
];

export type OnboardingPricingPlanCard = {
  id: AiPlanId;
  title: string;
  lines: string[];
};

/** Customer-facing plan cards after language pick (values from plan-features + ai-allowances). */
export function buildOnboardingPricingPlanCards(
  language?: string,
  interval: BillingInterval = 'monthly'
): { lead: string; plans: OnboardingPricingPlanCard[] } {
  const lang = asScriptedChatLang(language);
  const plans = PRICING_PLAN_ORDER.map((id) => {
    const features = PLAN_FEATURES[id];
    const allowance = AI_PLANS[id];
    return {
      id,
      title: pricingPlanTitle(lang, id, features.priceZarMonthly, allowance.label, interval),
      lines: pricingPlanCardLines(lang, id, features, allowance.monthlyEdits, interval),
    };
  });
  return { lead: pricingPlansLead(lang), plans };
}

export function buildOnboardingSelectablePlanCards(
  language?: string,
  interval: BillingInterval = 'monthly'
): { lead: string; plans: OnboardingPricingPlanCard[] } {
  const built = buildOnboardingPricingPlanCards(language, interval);
  const allowed = new Set<AiPlanId>(ONBOARDING_SELECTABLE_PLAN_ORDER);
  const lang = asScriptedChatLang(language);
  return {
    lead: pricingPlansChooseLead(lang),
    plans: built.plans.filter((p) => allowed.has(p.id)),
  };
}