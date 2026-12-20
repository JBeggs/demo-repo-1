import type { SiteConfigParsed } from './site-config-schema';

export type StoreLayoutId = 'modern' | 'classic' | 'minimal' | 'bold' | 'grid' | 'story';

export type HeaderVariantId = 'balanced' | 'centered' | 'compact' | 'split';

export type FooterVariantId = 'standard' | 'minimal' | 'columns';

export type PageHeroContent = {
  title?: string;
  heading?: string;
  intro?: string;
};

export type SitePageContent = {
  about?: PageHeroContent;
  contact?: PageHeroContent;
  shop?: PageHeroContent;
  home?: PageHeroContent;
};

export type SiteConfig = SiteConfigParsed;

export interface SiteConfigContact {
  email?: string;
  phone?: string;
  addressLine?: string;
}

export type SiteConfigCompanySource = {
  id: string;
  slug: string;
  name: string;
  email: string;
  phone?: string;
  description?: string;
  brand_color?: string;
  logo_url?: string;
  address_street?: string;
  address_city?: string;
  address_country?: string;
};

export function buildSiteConfig(input: {
  company: SiteConfigCompanySource;
  billingPlanId?: SiteConfig['billingPlanId'];
  siteMode?: SiteConfig['siteMode'];
  news?: SiteConfig['news'];
  layout: StoreLayoutId;
  headerVariant?: HeaderVariantId;
  footerVariant?: FooterVariantId;
  pageContent?: SitePageContent;
  brandColor: string;
  secondaryColor?: string;
  tagline?: string;
  heroImageUrl?: string;
  about?: string;
  policyPages?: SiteConfig['policyPages'];
  social?: SiteConfig['social'];
  productRefs: { id: string; slug: string }[];
  categoryId?: string;
  contactAddressLine?: string;
  pageHeroes?: SiteConfig['pageHeroes'];
  storefront?: SiteConfig['storefront'];
  deployId?: string;
  preferredLanguage?: string;
  preferredLanguageLabel?: string;
  commerce?: SiteConfig['commerce'];
  seo?: SiteConfig['seo'];
  analytics?: SiteConfig['analytics'];
  integrations?: SiteConfig['integrations'];
  featureConsent?: SiteConfig['featureConsent'];
  siteIcons?: SiteConfig['siteIcons'];
}): SiteConfig {
  const addressParts = [
    input.company.address_street,
    input.company.address_city,
    input.company.address_country,
  ].filter(Boolean);
  const street = input.company.address_street?.trim();
  const city = input.company.address_city?.trim();
  const explicitContactLine = input.contactAddressLine?.trim();
  let contactAddressLine = explicitContactLine || '';
  if (!contactAddressLine) {
    if (street && city && street.toLowerCase().includes(city.toLowerCase())) {
      contactAddressLine = street;
    } else if (street) {
      contactAddressLine = addressParts.join(', ');
    } else {
      contactAddressLine = addressParts.join(', ');
    }
  }

  return {
    version: Date.now(),
    configured: true,
    companyId: input.company.id,
    companySlug: input.company.slug,
    billingPlanId: input.billingPlanId ?? 'free',
    siteMode: input.siteMode ?? 'commerce',
    news: input.news,
    layout: input.layout,
    headerVariant: input.headerVariant ?? 'balanced',
    footerVariant: input.footerVariant ?? 'standard',
    brandColor: input.brandColor,
    secondaryColor: input.secondaryColor,
    pageContent: input.pageContent,
    logoUrl: input.company.logo_url || '',
    siteIcons: input.siteIcons,
    name: input.company.name,
    tagline: input.tagline,
    heroImageUrl: input.heroImageUrl,
    description: input.company.description || input.company.name,
    policyPages: input.policyPages,
    about: input.about,
    contact: {
      email: input.company.email?.trim() || undefined,
      phone: input.company.phone,
      addressLine: contactAddressLine,
    },
    pageHeroes: input.pageHeroes,
    storefront: input.storefront,
    social: input.social,
    productRefs: input.productRefs,
    categoryId: input.categoryId,
    publishedAt: new Date().toISOString(),
    deployId: input.deployId,
    preferredLanguage: input.preferredLanguage,
    preferredLanguageLabel: input.preferredLanguageLabel,
    commerce: input.commerce,
    seo: input.seo,
    analytics: input.analytics,
    integrations: input.integrations,
    featureConsent: input.featureConsent,
  };
}

/** Client-side fallback for storefront components (bundled at build). */
export function readSiteConfigClientFallback(): SiteConfig | null {
  if (typeof window === 'undefined') return null;
  const el = document.getElementById('site-config-json');
  if (!el?.textContent) return null;
  try {
    const parsed = JSON.parse(el.textContent) as SiteConfig;
    return parsed.configured ? parsed : null;
  } catch {
    return null;
  }
}

export function layoutStorageKey(companyId: string): string {
  return `sitebuilder_layout_${companyId}`;
}