import type { SiteConfig } from '@/lib/site-config';
import { featureConsentAccepted, type FeatureConsentId } from '@/lib/commerce/feature-consent';
import { resolveCommerceForSite } from '@/lib/commerce/resolve-storefront';
import { sfString, storefrontLang } from '@/lib/i18n/storefront-ui';

export type StorefrontPolicySlug = 'shipping' | 'returns' | 'faq' | 'privacy' | 'terms';

const POLICY_CONSENT: Record<StorefrontPolicySlug, FeatureConsentId> = {
  shipping: 'storefront_shipping_page',
  returns: 'storefront_returns_page',
  faq: 'storefront_faq_page',
  privacy: 'storefront_privacy_page',
  terms: 'storefront_terms_page',
};

export function policyPageEnabled(
  config: Pick<SiteConfig, 'billingPlanId' | 'featureConsent'>,
  slug: StorefrontPolicySlug
): boolean {
  return featureConsentAccepted(config, POLICY_CONSENT[slug]);
}

export function aboutPageEnabled(config: Pick<SiteConfig, 'billingPlanId' | 'featureConsent'>): boolean {
  return featureConsentAccepted(config, 'storefront_about_page');
}

export function articlesPromoEnabled(
  config: Pick<SiteConfig, 'billingPlanId' | 'featureConsent'>
): boolean {
  return featureConsentAccepted(config, 'storefront_articles_promo');
}

export function communityBandEnabled(
  config: Pick<SiteConfig, 'billingPlanId' | 'featureConsent'>
): boolean {
  return featureConsentAccepted(config, 'storefront_community_band');
}

export function cookieNoticeEnabled(
  config: Pick<SiteConfig, 'billingPlanId' | 'featureConsent' | 'analytics'>
): boolean {
  if (featureConsentAccepted(config, 'storefront_cookie_notice')) return true;
  if (config.analytics?.vercelAnalytics) return true;
  return false;
}

export function newsSectionFooterLinks(
  config: Pick<SiteConfig, 'news'>
): { href: string; label: string }[] {
  const sections = config.news?.sections ?? [];
  return sections.map((section) => ({
    href: `/category/${section.slug}`,
    label: section.name,
  }));
}

/** Primary news footer navigation (sections are a separate column). */
export function newsBrowseFooterLinks(
  config: Pick<SiteConfig, 'billingPlanId' | 'featureConsent' | 'preferredLanguage'>
): { href: string; label: string }[] {
  const lang = storefrontLang(config as SiteConfig);
  const links: { href: string; label: string }[] = [
    { href: '/articles', label: sfString(lang, 'footerAllStories') },
    { href: '/search', label: sfString(lang, 'footerSearch') },
    { href: '/contact', label: sfString(lang, 'footerContact') },
  ];
  if (policyPageEnabled(config, 'shipping')) {
    links.push({ href: '/shipping', label: sfString(lang, 'footerShipping') });
  }
  if (policyPageEnabled(config, 'returns')) {
    links.push({ href: '/returns', label: sfString(lang, 'footerReturns') });
  }
  if (policyPageEnabled(config, 'faq')) {
    links.push({ href: '/faq', label: sfString(lang, 'footerFaq') });
  }
  if (aboutPageEnabled(config)) {
    links.push({ href: '/about', label: sfString(lang, 'footerAbout') });
  }
  return links;
}

export function customerServiceLinks(
  config: Pick<SiteConfig, 'billingPlanId' | 'featureConsent' | 'preferredLanguage'>
): { href: string; label: string }[] {
  const lang = storefrontLang(config as SiteConfig);
  const links: { href: string; label: string }[] = [];
  if (policyPageEnabled(config, 'shipping')) {
    links.push({ href: '/shipping', label: sfString(lang, 'footerShipping') });
  }
  if (policyPageEnabled(config, 'returns')) {
    links.push({ href: '/returns', label: sfString(lang, 'footerReturns') });
  }
  if (policyPageEnabled(config, 'faq')) {
    links.push({ href: '/faq', label: sfString(lang, 'footerFaq') });
  }
  links.push({ href: '/contact', label: sfString(lang, 'footerContact') });
  if (aboutPageEnabled(config)) {
    links.push({ href: '/about', label: sfString(lang, 'footerAbout') });
  }
  return links;
}

export function utilityBarLinks(
  config: Pick<SiteConfig, 'billingPlanId' | 'featureConsent' | 'preferredLanguage'>
): { href: string; label: string }[] {
  const lang = storefrontLang(config as SiteConfig);
  const links: { href: string; label: string }[] = [
    { href: '/contact', label: sfString(lang, 'footerContact') },
  ];
  if (policyPageEnabled(config, 'faq')) {
    links.push({ href: '/faq', label: sfString(lang, 'footerFaq') });
  }
  return links;
}

export function commerceShopFooterLinks(
  config: Pick<SiteConfig, 'preferredLanguage'>
): { href: string; label: string }[] {
  const lang = storefrontLang(config as SiteConfig);
  return [
    { href: '/shop', label: sfString(lang, 'footerAllProducts') },
    { href: '/shop', label: sfString(lang, 'navProducts') },
  ];
}

/** Payment footer line only when online checkout is on and a card provider is configured. */
export function paymentFooterLine(config: SiteConfig): string | null {
  const commerce = resolveCommerceForSite(config);
  if (!commerce.onlineCheckoutEnabled) return null;
  const cardProviders = commerce.paymentProviders.filter((p) => p === 'yoco' || p === 'payfast');
  if (cardProviders.length === 0) return null;
  const lang = storefrontLang(config);
  const names = cardProviders.map((p) => (p === 'yoco' ? 'Yoco' : 'PayFast'));
  if (names.length === 1) {
    return sfString(lang, 'paymentFooterSingle', { provider: names[0] });
  }
  return sfString(lang, 'paymentFooterDual', { a: names[0], b: names[1] });
}

export function monogramFromName(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '?';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
}

export function trimBrandImageSrc(src?: string | null): string | undefined {
  const trimmed = src?.trim();
  return trimmed ? trimmed : undefined;
}

export function pickLogoSrc(config: Pick<SiteConfig, 'logoUrl'>): string | undefined {
  return trimBrandImageSrc(config.logoUrl);
}

export function pickHeroImageSrc(
  config: Pick<SiteConfig, 'heroImageUrl' | 'seo'>
): string | undefined {
  return trimBrandImageSrc(config.heroImageUrl) || trimBrandImageSrc(config.seo?.ogImageUrl);
}

/** Gradient backdrop for house hero when no usable banner image is available. */
export function houseHeroFallbackGradient(brandColor: string, secondaryColor: string): string {
  const secondary = secondaryColor || brandColor;
  return `linear-gradient(135deg, ${brandColor} 0%, ${secondary} 42%, ${brandColor}dd 78%, #1a1a1a 100%)`;
}

export function houseHeroOverlayGradient(brandColor: string, secondaryColor: string): string {
  const secondary = secondaryColor || brandColor;
  return `linear-gradient(105deg, ${brandColor}ee 0%, ${secondary}88 55%, rgba(0,0,0,0.45) 100%)`;
}