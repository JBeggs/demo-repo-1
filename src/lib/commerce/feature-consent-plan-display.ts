import { AI_PLANS, type AiPlanId } from '@/config/ai-allowances';
import { planPublicLabelLocalized } from '@/config/plan-display';
import { formatZarAmount } from '@/config/zar-format';
import { PLAN_FEATURES, planFeatures } from '@/config/plan-features';
import type { ScriptedChatLang } from '@/lib/i18n/scripted-chat-lang';
import { asScriptedChatLang } from '@/lib/i18n/scripted-chat-lang';
import { OWNER_FEATURE_CONSENT_LINKS } from './feature-consent-catalog';

export type FeatureConsentPlanSectionHeading = {
  planId: AiPlanId;
  label: string;
  priceZarMonthly: number | null;
  priceFormatted: string;
  keyLimitSummary: string;
  /** False when plan id is unknown or price is not defined in PLAN_FEATURES / AI_PLANS. */
  priceConfigured: boolean;
};

/** Upgrade / billing entry point on the owner dashboard (AI plans widget). */
export const FEATURE_CONSENT_UPGRADE_HREF = OWNER_FEATURE_CONSENT_LINKS.upgrade;

function formatPlanPrice(zar: number, lang: ScriptedChatLang): string {
  const perMonth = { en: '/month', af: '/maand', zu: '/inyanga', xh: '/inyanga' }[lang];
  return zar === 0 ? `R0${perMonth}` : `${formatZarAmount(zar)}${perMonth}`;
}

function keyLimitSummaryLocalized(
  planId: AiPlanId,
  siteMode: 'commerce' | 'news' | undefined,
  lang: ScriptedChatLang
): string {
  const aiPlan = AI_PLANS[planId];
  const caps = PLAN_FEATURES[planId];
  if (!aiPlan || !caps) return '';
  if (planId === 'news' || siteMode === 'news') {
    const news: Record<ScriptedChatLang, string> = {
      en: `News publisher · ${aiPlan.monthlyEdits.toLocaleString('en-US')} AI edits/month`,
      af: `Nuuspubliseerder · ${aiPlan.monthlyEdits.toLocaleString('en-US')} KI-wysigings/maand`,
      zu: `Umshicileli wezindaba · ${aiPlan.monthlyEdits.toLocaleString('en-US')} ukuhlela kwe-AI/inyanga`,
      xh: `Umshicileli wemihla · ${aiPlan.monthlyEdits.toLocaleString('en-US')} ukuhlela kwe-AI/inyanga`,
    };
    return news[lang];
  }
  const commerce: Record<ScriptedChatLang, string> = {
    en: `Up to ${caps.maxProducts} products · ${aiPlan.monthlyEdits} AI edits/month`,
    af: `Tot ${caps.maxProducts} produkte · ${aiPlan.monthlyEdits} KI-wysigings/maand`,
    zu: `Kufikela ku-${caps.maxProducts} imikhiqizo · ${aiPlan.monthlyEdits} ukuhlela kwe-AI/inyanga`,
    xh: `Ukufikela kwiimveliso ezi-${caps.maxProducts} · ${aiPlan.monthlyEdits} ukuhlela kwe-AI/inyanga`,
  };
  return commerce[lang];
}

/**
 * Plan price from PLAN_FEATURES.priceZarMonthly (sourced from AI_PLANS in plan-features.ts).
 * Key limits from PLAN_FEATURES.maxProducts and AI_PLANS.monthlyEdits.
 */
export function featureConsentPlanSectionHeading(
  planId: AiPlanId,
  siteMode?: 'commerce' | 'news',
  lang?: string
): FeatureConsentPlanSectionHeading {
  const scripted = asScriptedChatLang(lang);
  const aiPlan = AI_PLANS[planId];
  const caps = PLAN_FEATURES[planId];
  if (!aiPlan || !caps) {
    return {
      planId,
      label: planId,
      priceZarMonthly: null,
      priceFormatted: '',
      keyLimitSummary: '',
      priceConfigured: false,
    };
  }

  const priceZarMonthly = caps.priceZarMonthly;
  const priceConfigured =
    typeof priceZarMonthly === 'number' && priceZarMonthly === aiPlan.priceZar;

  const keyLimitSummary = keyLimitSummaryLocalized(planId, siteMode, scripted);

  return {
    planId,
    label: planPublicLabelLocalized(planId, scripted),
    priceZarMonthly,
    priceFormatted: formatPlanPrice(priceZarMonthly, scripted),
    keyLimitSummary,
    priceConfigured,
  };
}

export {
  FEATURE_CONSENT_NEWS_SECTION_COMMERCE_COPY,
  featureConsentNewsSectionCommerceCopy,
  featureConsentNewsUpgradeLinkLabel,
  featureConsentNewsUpgradeLinkLabelLocalized,
} from '@/lib/i18n/feature-consent-copy';

export const FEATURE_CONSENT_COMMERCE_ONLY_LOCKED_COPY =
  'This option is for online shop sites. It does not apply while your site runs as a news publisher.';

export const FEATURE_CONSENT_NEWS_ONLY_LOCKED_COPY =
  'Available on the News publisher plan when your site is set up as a news site.';

export function featureConsentOwnerPanelIntro(planLabel: string): string {
  return (
    `Plans set your product limits, AI edits, and which paid extras you can switch on. ` +
    `Choose what appears on your storefront — free features stay on by default on your ${planLabel} plan unless you turn them off.`
  );
}