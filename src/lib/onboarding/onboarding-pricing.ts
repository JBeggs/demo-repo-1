import {
  AI_PLANS,
  type AiPlanId,
} from '@/config/ai-allowances';
import {
  catalogEntry,
  type OnboardingPricingFeatureId,
} from '@/config/onboarding-pricing-catalog';
import { newsPlanGentleMention, pricingWelcomeBlurb } from '@/lib/i18n/onboarding-pricing-copy';
import {
  assistantMessage,
} from '@/lib/i18n/onboarding-assistant-copy';
import { asScriptedChatLang, isScriptedChatLang } from '@/lib/i18n/scripted-chat-lang';

export { pricingWelcomeBlurb };
import type { OnboardingState } from './types';

export type PaidExtraSelection = {
  featureId: OnboardingPricingFeatureId;
  label: string;
  priceZarMonthly?: number;
  planId?: AiPlanId;
};

export function appendPricingIntroOnce(
  message: string,
  state: OnboardingState
): { text: string; state: OnboardingState; embedPricingPlans: boolean } {
  if (state.pricingIntroShown) return { text: message, state, embedPricingPlans: false };
  return {
    text: message,
    state: { ...state, pricingIntroShown: true },
    embedPricingPlans: false,
  };
}

export function recordPaidExtra(
  state: OnboardingState,
  featureId: OnboardingPricingFeatureId
): { state: OnboardingState; mention: string | null } {
  const entry = catalogEntry(featureId);
  const existing = state.paidExtrasSelections || [];
  if (existing.some((e) => e.featureId === featureId)) {
    return { state, mention: null };
  }
  const selection: PaidExtraSelection = {
    featureId,
    label: entry.label,
    priceZarMonthly: entry.priceZarMonthly,
    planId: entry.planId,
  };
  const mention =
    featureId === 'plan_news'
      ? newsPlanGentleMention(state.chatLanguage)
      : entry.gentleMention;
  return {
    state: { ...state, paidExtrasSelections: [...existing, selection] },
    mention,
  };
}

export function reviewFeatureToPricingId(text: string): OnboardingPricingFeatureId | null {
  const t = text.toLowerCase();
  if (t.includes('cart') || t.includes('checkout') || t.includes('payment')) return 'online_payments';
  if (t.includes('custom domain') || t.includes('own domain')) return 'custom_domain';
  if (t.includes('cal.com') || t.includes('courier guy') || t.includes('courier')) {
    return 'newsletter_booking';
  }
  if (t.includes('booking') && !t.includes('newsletter')) return 'newsletter_booking';
  if (t.includes('all of the above')) return 'online_payments';
  return null;
}

export function paymentsProviderPrompt(lang?: string): string {
  const code = isScriptedChatLang(lang) ? lang : asScriptedChatLang(lang);
  return assistantMessage(code, 'paymentsProviderPrompt');
}

export function formatPaidExtrasSummary(state: OnboardingState): string | null {
  return formatPaidExtrasSummaryLocalized(state);
}

export function formatPaidExtrasSummaryLocalized(state: OnboardingState): string | null {
  const extras = state.paidExtrasSelections || [];
  if (!extras.length) return null;
  const lang = isScriptedChatLang(state.chatLanguage)
    ? state.chatLanguage
    : asScriptedChatLang(state.chatLanguage);
  const lines = extras.map((e) => {
    if (e.priceZarMonthly !== undefined && e.planId) {
      const plan = e.planId && e.planId in AI_PLANS ? AI_PLANS[e.planId as AiPlanId] : null;
      return assistantMessage(lang, 'paidExtrasLinePriced', {
        label: e.label,
        planLabel: plan?.label ?? e.planId ?? '',
        price: String(e.priceZarMonthly),
      });
    }
    return assistantMessage(lang, 'paidExtrasLineNoted', { label: e.label });
  });
  const monthly = extras
    .filter((e) => e.priceZarMonthly !== undefined)
    .reduce((sum, e) => sum + (e.priceZarMonthly || 0), 0);
  const footer =
    monthly > 0
      ? assistantMessage(lang, 'paidExtrasFooterMonthly', { monthly: String(monthly) })
      : assistantMessage(lang, 'paidExtrasFooterFree');
  return `${assistantMessage(lang, 'paidExtrasHeader')}\n${lines.join('\n')}${footer}`;
}

export function imageGenerationPricingNote(): string {
  return catalogEntry('ai_image_generation').gentleMention;
}