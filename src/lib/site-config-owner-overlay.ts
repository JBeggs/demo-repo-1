import { z } from 'zod';
import type { SiteConfig } from '@/lib/site-config';
import {
  ownerBrandOverlaySchema,
  storefrontPageHeroSchema,
  storefrontSiteSettingsSchema,
} from '@/lib/site-config-schema';
import {
  analyticsSettingsSchema,
  commerceSettingsSchema,
  integrationsSettingsSchema,
  mergeAnalyticsSettings,
  mergeCommerceSettings,
  mergeIntegrationsSettings,
  mergeSeoSettings,
  seoSettingsSchema,
} from '@/lib/site-config-commerce';
import { mergeFeatureConsent, type FeatureConsentMap } from '@/lib/commerce/feature-consent';
const pageSeoEntrySchema = z.object({
  title: z.string().max(70).optional(),
  metaDescription: z.string().max(160).optional(),
  ogImageUrl: z.string().max(2_000_000).optional(),
  noIndex: z.boolean().optional(),
});

const catalogSeoSchema = z.object({
  productTitleTemplate: z.string().max(120).optional(),
  productDescriptionTemplate: z.string().max(200).optional(),
  articleTitleTemplate: z.string().max(120).optional(),
  articleDescriptionTemplate: z.string().max(200).optional(),
});

const productSeoEntrySchema = z.object({
  title: z.string().max(70).optional(),
  description: z.string().max(160).optional(),
  ogImage: z.string().max(2_000_000).optional(),
  noIndex: z.boolean().optional(),
});

/** Backend `SiteSetting.key` for owner-editable runtime overlay (model `SiteSetting`, type `json`). */
export const SITE_BUILDER_OWNER_OVERLAY_SETTING_KEY = 'site_builder_owner_overlay';

export const siteConfigOwnerOverlaySchema = z.object({
  version: z.number().optional(),
  commerce: commerceSettingsSchema.partial().optional(),
  seo: seoSettingsSchema.partial().optional(),
  analytics: analyticsSettingsSchema.partial().optional(),
  integrations: integrationsSettingsSchema.partial().optional(),
  featureConsent: z.record(z.string(), z.boolean()).optional(),
  pageSeo: z.record(z.string(), pageSeoEntrySchema).optional(),
  catalogSeo: catalogSeoSchema.optional(),
  productSeo: z.record(z.string(), productSeoEntrySchema).optional(),
  pageHeroes: z.record(z.string(), storefrontPageHeroSchema).optional(),
  brand: ownerBrandOverlaySchema.optional(),
  storefront: storefrontSiteSettingsSchema.optional(),
});

export type SiteConfigOwnerOverlay = z.infer<typeof siteConfigOwnerOverlaySchema>;

export function parseSiteConfigOwnerOverlay(input: unknown): SiteConfigOwnerOverlay | null {
  const parsed = siteConfigOwnerOverlaySchema.safeParse(input);
  return parsed.success ? parsed.data : null;
}

export function mergeOwnerOverlayIntoSiteConfig(
  base: SiteConfig,
  overlay: SiteConfigOwnerOverlay | null | undefined
): SiteConfig {
  if (!overlay) return base;
  const featureConsent: FeatureConsentMap | undefined = overlay.featureConsent
    ? mergeFeatureConsent({ ...base.featureConsent, ...overlay.featureConsent })
    : base.featureConsent;
  const pageSeo = overlay.pageSeo
    ? { ...(base.pageSeo || {}), ...overlay.pageSeo }
    : base.pageSeo;
  const catalogSeo = overlay.catalogSeo
    ? { ...(base.catalogSeo || {}), ...overlay.catalogSeo }
    : base.catalogSeo;
  const pageHeroes = overlay.pageHeroes
    ? { ...(base.pageHeroes || {}), ...overlay.pageHeroes }
    : base.pageHeroes;
  const productSeo = overlay.productSeo
    ? { ...(base.productSeo || {}), ...overlay.productSeo }
    : base.productSeo;
  const brand = overlay.brand;
  const storefront = overlay.storefront
    ? { ...(base.storefront || {}), ...overlay.storefront }
    : base.storefront;
  return {
    ...base,
    pageSeo,
    catalogSeo,
    pageHeroes,
    productSeo,
    storefront,
    ...(brand?.logoUrl ? { logoUrl: brand.logoUrl } : {}),
    ...(brand?.brandColor ? { brandColor: brand.brandColor } : {}),
    ...(brand?.layout ? { layout: brand.layout } : {}),
    commerce: mergeCommerceSettings({ ...base.commerce, ...overlay.commerce }),
    seo: mergeSeoSettings({ ...base.seo, ...overlay.seo }),
    analytics: mergeAnalyticsSettings({ ...base.analytics, ...overlay.analytics }),
    integrations: mergeIntegrationsSettings({ ...base.integrations, ...overlay.integrations }),
    featureConsent,
    version: overlay.version ?? base.version,
  };
}