import type { FeatureConsentId } from '@/lib/commerce/feature-consent';
import {
  FEATURE_CONSENT_CATALOG,
  featuresOfferedInOnboarding,
  planMeetsFeature,
} from '@/lib/commerce/feature-consent';
import type { OnboardingState } from './types';
import { featureConsentExplanation } from '@/lib/i18n/feature-consent-copy';
import { asScriptedChatLang } from '@/lib/i18n/scripted-chat-lang';
import { customDomainYearlyPricesPlanLine } from '@/lib/i18n/custom-domain-pricing-copy';
import type { AiPlanId } from '@/config/ai-allowances';

export type OptionalExtraRow = {
  id: FeatureConsentId;
  title: string;
  description: string;
  planNote: string;
  allowed: boolean;
};

export function offeredOptionalExtras(state: OnboardingState): OptionalExtraRow[] {
  const lang = asScriptedChatLang(state.chatLanguage);
  const offered = new Set(featuresOfferedInOnboarding(state));
  const planId = (state.billingPlanId || 'free') as AiPlanId;

  return FEATURE_CONSENT_CATALOG.filter((f) => offered.has(f.id)).map((meta) => {
    const copy = featureConsentExplanation(lang, meta.id);
    const allowed = planMeetsFeature(meta.minPlan, planId);
    const planNote =
      meta.id === 'custom_domain'
        ? `${copy.planNote} ${customDomainYearlyPricesPlanLine(lang)}`
        : copy.planNote;
    return {
      id: meta.id,
      title: copy.title,
      description: copy.body,
      planNote,
      allowed,
    };
  });
}

export function selectedOptionalExtraIds(state: OnboardingState): FeatureConsentId[] {
  if (state.optionalExtrasSelectedIds?.length) {
    return [...state.optionalExtrasSelectedIds];
  }
  return offeredOptionalExtras(state)
    .filter((row) => state.featureConsent?.[row.id] === true)
    .map((row) => row.id);
}

export function syncOptionalExtrasSelectionDraft(
  state: OnboardingState,
  selected: FeatureConsentId[]
): OnboardingState {
  const planId = (state.billingPlanId || 'free') as AiPlanId;
  const offered = new Set(featuresOfferedInOnboarding(state));
  const selectedSet = new Set(selected);
  const consent = { ...(state.featureConsent || {}) };
  for (const meta of FEATURE_CONSENT_CATALOG) {
    if (!offered.has(meta.id)) continue;
    const picked = selectedSet.has(meta.id);
  if (picked && planMeetsFeature(meta.minPlan, planId)) {
      consent[meta.id] = true;
    } else if (!picked) {
      consent[meta.id] = false;
    }
  }
  return {
    ...state,
    optionalExtrasSelectedIds: [...selected],
    featureConsent: consent,
  };
}

export function applyOptionalExtrasSelection(
  state: OnboardingState,
  selected: FeatureConsentId[]
): OnboardingState {
  const planId = (state.billingPlanId || 'free') as AiPlanId;
  const offered = new Set(featuresOfferedInOnboarding(state));
  const selectedSet = new Set(selected);
  const consent = { ...(state.featureConsent || {}) };
  for (const meta of FEATURE_CONSENT_CATALOG) {
    if (!offered.has(meta.id)) continue;
    consent[meta.id] =
      selectedSet.has(meta.id) && planMeetsFeature(meta.minPlan, planId);
  }
  return {
    ...state,
    optionalExtrasSelectedIds: [...selected],
    featureConsent: consent,
    optionalExtrasCompleted: true,
  };
}

export const OPTIONAL_EXTRAS_SKIP_TOKEN = '__extras_skip__';
export const OPTIONAL_EXTRAS_CONTINUE_TOKEN = '__extras_continue__';