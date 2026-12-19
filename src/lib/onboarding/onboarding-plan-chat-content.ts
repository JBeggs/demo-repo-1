import { AI_PLANS, type AiPlanId } from '@/config/ai-allowances';
import { formatPlanPriceLine } from '@/config/plan-display';
import { formatZarAmount } from '@/config/zar-format';
import { SCRIPTED_CHAT_LANG_CODES, type ScriptedChatLang } from '@/lib/i18n/scripted-chat-lang';
import { buildOnboardingPricingPlanCards } from './onboarding-pricing-plans';
import type { ChatMessage } from './types';

const PLAN_IDS: AiPlanId[] = ['free', 'start', 'grow', 'business', 'news'];

function planListingNeedlesForLang(lang: ScriptedChatLang): string[] {
  const needles = new Set<string>();
  for (const id of PLAN_IDS) {
    needles.add(formatPlanPriceLine(id, 'monthly', lang));
    needles.add(formatPlanPriceLine(id, 'annual', lang));
    const zar = AI_PLANS[id].priceZar;
    if (zar > 0) {
      needles.add(formatZarAmount(zar));
      needles.add(formatZarAmount(zar).replace(' ', ','));
    }
  }
  const { plans } = buildOnboardingPricingPlanCards(lang);
  for (const plan of plans) {
    needles.add(plan.title);
    for (const line of plan.lines) {
      if (/R\d/.test(line)) needles.add(line.trim());
    }
  }
  return [...needles].filter((n) => n.length > 2);
}

const ALL_PLAN_LISTING_NEEDLES = SCRIPTED_CHAT_LANG_CODES.flatMap((lang) =>
  planListingNeedlesForLang(lang)
);

/** True when assistant bubble text duplicates embedded plan cards (picker is the only list). */
export function assistantBubbleListsPlanOffers(content: string): boolean {
  const text = content.trim();
  if (!text) return false;
  const lower = text.toLowerCase();
  for (const needle of ALL_PLAN_LISTING_NEEDLES) {
    if (text.includes(needle)) return true;
  }
  if (/business,\s*r\s*449/i.test(text)) return true;
  if (/news.*r\s*1[,\s]?298/i.test(text)) return true;
  if (lower.includes('r1,298') || lower.includes('r1 298')) return true;
  return false;
}

export function stripReadOnlyPricingEmbeds(messages: ChatMessage[]): ChatMessage[] {
  return messages.map((m) => {
    if (m.role !== 'assistant' || !m.embedPricingPlans) return m;
    if (m.pricingPlansSelectable) {
      const { pricingPlans: _drop, ...rest } = m;
      return rest;
    }
    const {
      embedPricingPlans: _e,
      pricingPlans: _p,
      pricingPlansLead: _l,
      pricingPlansSelectable: _s,
      ...rest
    } = m;
    return rest;
  });
}

export function assertNoPlanListingsOutsidePicker(messages: ChatMessage[]): void {
  for (const m of messages) {
    if (m.role !== 'assistant') continue;
    if (m.embedPricingPlans && m.pricingPlansSelectable) {
      if (assistantBubbleListsPlanOffers(m.content)) {
        throw new Error(
          `Plan names or prices must not appear in assistant text when the plan picker is embedded (message ${m.id}).`
        );
      }
      continue;
    }
    if (assistantBubbleListsPlanOffers(m.content)) {
      throw new Error(
        `Plan names or prices must not appear in chat outside the plan picker (message ${m.id}).`
      );
    }
  }
}