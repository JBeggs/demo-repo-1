import type { AiPlanId } from '@/config/ai-allowances';
import type { SiteConfig } from '@/lib/site-config';
import { commerceSettingsForBillingPlan, integrationsForBillingPlan } from './plan-commerce';
import { featureConsentAccepted } from './feature-consent';

export function resolveCommerceForSite(config: SiteConfig) {
  const planId = (config.billingPlanId || 'free') as AiPlanId;
  return commerceSettingsForBillingPlan(
    planId,
    config.commerce,
    config.featureConsent,
    config.siteMode
  );
}

export function resolveIntegrationsForSite(config: SiteConfig) {
  const planId = (config.billingPlanId || 'free') as AiPlanId;
  return integrationsForBillingPlan(
    planId,
    config.integrations,
    config.featureConsent,
    config.siteMode
  );
}

/** Public news chrome is tied to onboarding site type; optional extras (newsletter, etc.) stay consent-gated. */
export function showNewsPublisherSite(config: SiteConfig): boolean {
  return config.siteMode === 'news';
}