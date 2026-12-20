import type { AiPlanId } from '@/config/ai-allowances';
import { DEFAULT_AI_PLAN_ID } from '@/config/ai-allowances';
import type { CommerceSettings } from '@/lib/site-config-commerce';
import type { IntegrationsSettings } from '@/lib/site-config-commerce';
import {
  commerceFromFeatureConsent,
  featureConsentWithSiteDefaults,
  integrationsFromFeatureConsent,
  type FeatureConsentMap,
} from '@/lib/commerce/feature-consent';

export function commerceSettingsForBillingPlan(
  planId: AiPlanId = DEFAULT_AI_PLAN_ID,
  existing?: Partial<CommerceSettings> | null,
  consent?: FeatureConsentMap | null,
  siteMode?: 'commerce' | 'news'
): CommerceSettings {
  const resolved = featureConsentWithSiteDefaults(consent, { billingPlanId: planId, siteMode });
  return commerceFromFeatureConsent(planId, resolved, existing);
}

export function integrationsForBillingPlan(
  planId: AiPlanId,
  existing?: Partial<IntegrationsSettings> | null,
  consent?: FeatureConsentMap | null,
  siteMode?: 'commerce' | 'news'
): IntegrationsSettings {
  const resolved = featureConsentWithSiteDefaults(consent, { billingPlanId: planId, siteMode });
  return integrationsFromFeatureConsent(planId, resolved, existing);
}