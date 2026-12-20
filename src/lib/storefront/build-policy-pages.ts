import type { SiteConfig } from '@/lib/site-config';
import type { FeatureConsentMap } from '@/lib/commerce/feature-consent';
import { defaultPolicyBody } from './policy-placeholders';
import type { StorefrontPolicySlug } from './storefront-site';

const SLUGS: StorefrontPolicySlug[] = ['shipping', 'returns', 'faq', 'privacy', 'terms'];

const CONSENT_FOR_SLUG: Record<StorefrontPolicySlug, keyof FeatureConsentMap> = {
  shipping: 'storefront_shipping_page',
  returns: 'storefront_returns_page',
  faq: 'storefront_faq_page',
  privacy: 'storefront_privacy_page',
  terms: 'storefront_terms_page',
};

export function buildPolicyPagesForConfig(
  consent: FeatureConsentMap | undefined,
  config: Pick<SiteConfig, 'name' | 'contact' | 'preferredLanguage'>
): SiteConfig['policyPages'] {
  const out: NonNullable<SiteConfig['policyPages']> = {};
  for (const slug of SLUGS) {
    if (consent?.[CONSENT_FOR_SLUG[slug]] === true) {
      const body = defaultPolicyBody(slug, config);
      if (body.trim()) {
        out[slug] = { body };
      }
    }
  }
  return Object.keys(out).length ? out : undefined;
}