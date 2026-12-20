import type { SiteConfig } from '@/lib/site-config';
import { sfString, storefrontLang } from '@/lib/i18n/storefront-ui';
import type { StorefrontPolicySlug } from './storefront-site';

type PolicyInput = Pick<SiteConfig, 'name' | 'contact' | 'preferredLanguage'>;

const OWNER_PLACEHOLDER_LINE =
  /^(?:_(?:Add more questions|Update this page|Add your return|Customise this policy|Add terms your adviser).*)$/i;

export function isPolicyOwnerPlaceholderLine(line: string): boolean {
  return OWNER_PLACEHOLDER_LINE.test(line.trim());
}

export function sanitizePolicyBody(body: string): string {
  return body
    .split('\n')
    .filter((line) => !isPolicyOwnerPlaceholderLine(line))
    .join('\n')
    .trim();
}

function contactLine(config: PolicyInput): string {
  const lang = storefrontLang(config as SiteConfig);
  const bits = [
    config.contact.email ? sfString(lang, 'policyContactEmail', { email: config.contact.email }) : null,
    config.contact.phone ? sfString(lang, 'policyContactPhone', { phone: config.contact.phone }) : null,
  ].filter(Boolean);
  return bits.length ? bits.join(' · ') : sfString(lang, 'policyContactFallback');
}

const POLICY_MARKDOWN_KEY: Record<StorefrontPolicySlug, 'policyShippingMarkdown' | 'policyReturnsMarkdown' | 'policyFaqMarkdown' | 'policyPrivacyMarkdown' | 'policyTermsMarkdown'> = {
  shipping: 'policyShippingMarkdown',
  returns: 'policyReturnsMarkdown',
  faq: 'policyFaqMarkdown',
  privacy: 'policyPrivacyMarkdown',
  terms: 'policyTermsMarkdown',
};

export function defaultPolicyBody(slug: StorefrontPolicySlug, config: PolicyInput): string {
  const lang = storefrontLang(config as SiteConfig);
  const shop = config.name;
  const contact = contactLine(config);
  const key = POLICY_MARKDOWN_KEY[slug];
  return sanitizePolicyBody(sfString(lang, key, { shop, contact }));
}

function isEnglishTemplatePolicyBody(
  slug: StorefrontPolicySlug,
  body: string,
  config: PolicyInput
): boolean {
  const enDefault = defaultPolicyBody(slug, { ...config, preferredLanguage: 'en' });
  return sanitizePolicyBody(body) === enDefault;
}

export function policyBodyFromConfig(
  config: SiteConfig,
  slug: StorefrontPolicySlug
): string {
  const stored = config.policyPages?.[slug]?.body;
  if (stored?.trim()) {
    const cleaned = sanitizePolicyBody(stored.trim());
    const lang = storefrontLang(config);
    if (lang !== 'en' && isEnglishTemplatePolicyBody(slug, cleaned, config)) {
      return defaultPolicyBody(slug, config);
    }
    return cleaned;
  }
  return defaultPolicyBody(slug, config);
}