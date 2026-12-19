import type { AiPlanId } from '@/config/ai-allowances';
import { PLAN_FEATURES } from '@/config/plan-features';
import { AI_PLANS } from '@/config/ai-allowances';
import type { FeatureConsentId } from '@/lib/commerce/feature-consent';
import { FEATURE_CONSENT_CATALOG } from '@/lib/commerce/feature-consent-catalog';
import { pricingPlanTitle } from '@/lib/i18n/onboarding-pricing-plans-copy';
import { planPublicLabel } from '@/config/plan-display';
import { asScriptedChatLang } from '@/lib/i18n/scripted-chat-lang';
import { uiString } from '@/lib/i18n/onboarding-ui';
import { customDomainYearlyPricesPlanLine } from '@/lib/i18n/custom-domain-pricing-copy';
import { ONBOARDING_SELECTABLE_PLAN_ORDER } from './onboarding-pricing-plans';

export const ONBOARDING_PLAN_TOKEN_PREFIX = '__onboarding_plan__:';

export const ONBOARDING_CHANGE_PLAN_TOKEN = '__onboarding_change_plan__';

export function onboardingPlanToken(planId: AiPlanId): string {
  return `${ONBOARDING_PLAN_TOKEN_PREFIX}${planId}`;
}

export function parseOnboardingPlanToken(input: string): AiPlanId | null {
  const trimmed = input.trim();
  if (!trimmed.startsWith(ONBOARDING_PLAN_TOKEN_PREFIX)) return null;
  const id = trimmed.slice(ONBOARDING_PLAN_TOKEN_PREFIX.length) as AiPlanId;
  if (ONBOARDING_SELECTABLE_PLAN_ORDER.includes(id)) return id;
  return null;
}

export function planDisplayTitle(language: string | undefined, planId: AiPlanId): string {
  const lang = asScriptedChatLang(language);
  const features = PLAN_FEATURES[planId];
  const allowance = AI_PLANS[planId];
  return pricingPlanTitle(
    lang,
    planId,
    features.priceZarMonthly,
    planPublicLabel(planId)
  );
}

export function minPlanForFeature(featureId: FeatureConsentId): AiPlanId {
  return FEATURE_CONSENT_CATALOG.find((f) => f.id === featureId)?.minPlan ?? 'start';
}

export function planUpgradeMessage(
  language: string | undefined,
  featureId: FeatureConsentId,
  currentPlan: AiPlanId
): { body: string; requiredPlan: AiPlanId } {
  const lang = asScriptedChatLang(language);
  const requiredPlan = minPlanForFeature(featureId);
  const requiredTitle = planDisplayTitle(language, requiredPlan);
  const currentTitle = planDisplayTitle(language, currentPlan);
  const meta = FEATURE_CONSENT_CATALOG.find((f) => f.id === featureId);
  const featureLabel = meta?.label ?? featureId.replace(/_/g, ' ');
  let body = uiString(lang, 'planUpgradeNeeded')
    .replace('{feature}', featureLabel)
    .replace('{requiredPlan}', requiredTitle)
    .replace('{currentPlan}', currentTitle);
  if (featureId === 'custom_domain') {
    body = `${body} ${customDomainYearlyPricesPlanLine(lang)}`;
  }
  return { body, requiredPlan };
}

export function planSwitchButtonLabel(language: string | undefined, planId: AiPlanId): string {
  const lang = asScriptedChatLang(language);
  return uiString(lang, 'planSwitchTo').replace('{plan}', planDisplayTitle(language, planId));
}