import type { AiPlanId } from './ai-allowances';
import { AI_PLANS } from './ai-allowances';
import {
  type BillingInterval,
  planPriceZarForInterval,
} from './billing-checkout';
import { formatZarAmount } from './zar-format';

/** User-facing plan name (News shows Beta). */
export function planPublicLabel(planId: AiPlanId): string {
  const base = AI_PLANS[planId]?.label ?? planId;
  if (planId === 'news') return `${base} (Beta)`;
  return base;
}

export function planPublicLabelLocalized(
  planId: AiPlanId,
  lang: 'en' | 'af' | 'zu' | 'xh'
): string {
  const localized: Partial<Record<AiPlanId, Record<'en' | 'af' | 'zu' | 'xh', string>>> = {
    free: { en: 'Free', af: 'Gratis', zu: 'Mahhala', xh: 'Simahla' },
    start: { en: 'Start', af: 'Start', zu: 'Isiqalo', xh: 'Isiqalo' },
    grow: { en: 'Grow', af: 'Grow', zu: 'Ukukhula', xh: 'Ukukhula' },
    business: { en: 'Business', af: 'Business', zu: 'Ibhizinisi', xh: 'Ishishini' },
    news: { en: 'News (Beta)', af: 'Nuus (Beta)', zu: 'Izindaba (Beta)', xh: 'Iindaba (Beta)' },
  };
  return localized[planId]?.[lang] ?? planPublicLabel(planId);
}

export function formatPlanPriceLine(
  planId: AiPlanId,
  interval: BillingInterval,
  lang: 'en' | 'af' | 'zu' | 'xh' = 'en'
): string {
  const label = planPublicLabel(planId);
  const zar = planPriceZarForInterval(planId, interval);
  if (planId === 'free') {
    const phrase = {
      en: 'Free plan — R0',
      af: 'Gratis-plan — R0',
      zu: 'Uhlelo lwamahhala — R0',
      xh: 'Iplani yasimahla — R0',
    };
    return phrase[lang];
  }
  const formatted = formatZarAmount(zar);
  if (interval === 'annual') {
    const perYear = { en: '/yr', af: '/jr', zu: '/unyaka', xh: '/unyaka' };
    return `${label}, ${formatted}${perYear[lang]}`;
  }
  const perMo = { en: '/mo', af: '/maand', zu: '/inyanga', xh: '/inyanga' };
  return `${label}, ${formatted}${perMo[lang]}`;
}