import type { OnboardingState } from '@/lib/onboarding/types';
import {
  buildOnboardingPricingPlanCards,
  buildOnboardingSelectablePlanCards,
} from '@/lib/onboarding/onboarding-pricing-plans';
import { isScriptedChatLang } from '@/lib/i18n/scripted-chat-lang';
import { translateUserFacingLines } from '@/lib/i18n/onboarding-ui-translate';

export async function localizeScriptedTurnResult<
  T extends {
    assistantMessage: string;
    quickReplies?: string[];
    state: OnboardingState;
    embedPricingPlans?: boolean;
    pricingPlansSelectable?: boolean;
    pricingPlans?: { id: string; title: string; lines: string[] }[];
    pricingPlansLead?: string;
    selectedBillingPlanId?: string;
  },
>(result: T): Promise<T> {
  let pricingPlans = result.pricingPlans;
  let pricingPlansLead = result.pricingPlansLead;
  if (result.embedPricingPlans) {
    if (result.pricingPlansSelectable) {
      const built = buildOnboardingSelectablePlanCards(result.state.chatLanguage);
      pricingPlansLead = pricingPlansLead ?? built.lead;
      pricingPlans = undefined;
    } else {
      const built = buildOnboardingPricingPlanCards(result.state.chatLanguage);
      pricingPlansLead = pricingPlansLead ?? built.lead;
      pricingPlans = pricingPlans ?? built.plans;
    }
  }

  const lang = result.state.chatLanguage;
  if (!lang || isScriptedChatLang(lang)) {
    return { ...result, pricingPlans, pricingPlansLead };
  }

  const lines = [result.assistantMessage, ...(result.quickReplies ?? [])];
  const translated = await translateUserFacingLines(
    lang,
    lines,
    result.state.chatLanguageCustom
  );

  if (result.embedPricingPlans && !result.pricingPlansSelectable && pricingPlans?.length) {
    const flat = [
      pricingPlansLead || '',
      ...pricingPlans.flatMap((p) => [p.title, ...p.lines]),
    ];
    const tr = await translateUserFacingLines(lang, flat, result.state.chatLanguageCustom);
    let i = 0;
    pricingPlansLead = tr[i++] || pricingPlansLead;
    pricingPlans = pricingPlans.map((p) => {
      const title = tr[i++] ?? p.title;
      const planLines = p.lines.map((line, idx) => tr[i + idx] || line);
      i += p.lines.length;
      return { ...p, title, lines: planLines };
    });
  }

  return {
    ...result,
    assistantMessage: translated[0] ?? result.assistantMessage,
    quickReplies:
      translated.length > 1 ? translated.slice(1) : result.quickReplies,
    pricingPlans,
    pricingPlansLead,
  };
}