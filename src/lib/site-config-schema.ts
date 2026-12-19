import { z } from 'zod';
import {
  analyticsSettingsSchema,
  commerceSettingsSchema,
  integrationsSettingsSchema,
  seoSettingsSchema,
} from './site-config-commerce';
import { FEATURE_CONSENT_IDS } from '@/lib/commerce/feature-consent';

const featureConsentSchema = z
  .object(
    Object.fromEntries(FEATURE_CONSENT_IDS.map((id) => [id, z.boolean().optional()])) as Record<
      string,
      z.ZodOptional<z.ZodBoolean>
    >
  )
  .optional();

export const billingPlanIdSchema = z.enum(['free', 'start', 'grow', 'business', 'news']);

export const storeLayoutSchema = z.enum(['modern', 'classic', 'minimal', 'bold', 'grid', 'story']);

export const headerVariantSchema = z.enum(['balanced', 'centered', 'compact', 'split']).default('balanced');

export const footerVariantSchema = z.enum(['standard', 'minimal', 'columns']).default('standard');

export const pageHeroSchema = z.object({
  title: z.string().max(120).optional(),
  heading: z.string().max(200).optional(),
  intro: z.string().max(2000).optional(),
});

export const storefrontPageHeroSchema = z.object({
  heading: z.string().max(200).optional(),
  subline: z.string().max(2000).optional(),
  imageUrl: z.string().max(2_000_000).optional(),
  buttonLabel: z.string().max(80).optional(),
  buttonHref: z.string().max(500).optional(),
});

export const ownerBrandOverlaySchema = z.object({
  logoUrl: z.string().max(2_000_000).optional(),
  brandColor: z
    .string()
    .regex(/^#[0-9A-Fa-f]{6}$/)
    .optional(),
  layout: storeLayoutSchema.optional(),
});

export const storefrontSiteSettingsSchema = z.object({
  announcementText: z.string().max(500).optional(),
  contactHours: z.string().max(500).optional(),
  contactResponseNote: z.string().max(500).optional(),
  trustNotes: z.string().max(2000).optional(),
});

export const pageContentSchema = z.object({
  about: pageHeroSchema.optional(),
  contact: pageHeroSchema.optional(),
  shop: pageHeroSchema.optional(),
  home: pageHeroSchema.optional(),
});

export const policyPageEntrySchema = z.object({
  body: z.string().max(50000).optional(),
});

export const policyPagesSchema = z.object({
  shipping: policyPageEntrySchema.optional(),
  returns: policyPageEntrySchema.optional(),
  faq: policyPageEntrySchema.optional(),
  privacy: policyPageEntrySchema.optional(),
  terms: policyPageEntrySchema.optional(),
});

export const siteModeSchema = z.enum(['commerce', 'news']).default('commerce');

export const newsSettingsSchema = z.object({
  coverageAreas: z.string().max(500).optional(),
  sections: z.array(
    z.object({
      slug: z.string().min(1),
      name: z.string().min(1),
      color: z.string().optional(),
    })
  ),
  editors: z.array(
    z.object({
      slug: z.string().min(1),
      name: z.string().min(1),
    })
  ),
  breakingHeadline: z.string().max(300).optional(),
});

export const siteIconsSchema = z.object({
  faviconUrl: z.string().min(1),
  iconUrl: z.string().min(1),
  appleTouchIconUrl: z.string().min(1),
  icon192Url: z.string().min(1),
  icon512Url: z.string().min(1),
  manifestUrl: z.string().min(1),
});

export const siteConfigSchema = z.object({
  version: z.number().int().positive(),
  configured: z.boolean(),
  companyId: z.string().min(1),
  companySlug: z.string().min(1),
  /** Active billing tier — gates checkout, domains, etc. (defaults to Free at launch). */
  billingPlanId: billingPlanIdSchema.default('free'),
  siteMode: siteModeSchema.optional(),
  layout: storeLayoutSchema,
  headerVariant: headerVariantSchema.optional(),
  footerVariant: footerVariantSchema.optional(),
  brandColor: z.string().regex(/^#[0-9A-Fa-f]{6}$/),
  secondaryColor: z.string().regex(/^#[0-9A-Fa-f]{6}$/).optional(),
  logoUrl: z.string(),
  /** Per-site favicon / manifest paths under public/images/brand (set when a logo is published). */
  siteIcons: siteIconsSchema.optional(),
  pageSeo: z
    .record(
      z.string(),
      z.object({
        title: z.string().max(70).optional(),
        metaDescription: z.string().max(160).optional(),
        ogImageUrl: z.string().max(2_000_000).optional(),
        noIndex: z.boolean().optional(),
      })
    )
    .optional(),
  catalogSeo: z
    .object({
      productTitleTemplate: z.string().max(120).optional(),
      productDescriptionTemplate: z.string().max(200).optional(),
      articleTitleTemplate: z.string().max(120).optional(),
      articleDescriptionTemplate: z.string().max(200).optional(),
    })
    .optional(),
  productSeo: z
    .record(
      z.string(),
      z.object({
        title: z.string().max(70).optional(),
        description: z.string().max(160).optional(),
        ogImage: z.string().max(2_000_000).optional(),
        noIndex: z.boolean().optional(),
      })
    )
    .optional(),
  name: z.string().min(1).max(200),
  tagline: z.string().max(300).optional(),
  heroImageUrl: z.string().max(2000).optional(),
  description: z.string().max(5000),
  policyPages: policyPagesSchema.optional(),
  about: z.string().max(10000).optional(),
  pageContent: pageContentSchema.optional(),
  pageHeroes: z.record(z.string(), storefrontPageHeroSchema).optional(),
  storefront: storefrontSiteSettingsSchema.optional(),
  contact: z.object({
    email: z.string().email().optional(),
    phone: z.string().max(40).optional(),
    addressLine: z.string().max(500).optional(),
  }),
  social: z
    .object({
      facebook: z.string().url().optional(),
      instagram: z.string().url().optional(),
      twitter: z.string().url().optional(),
      linkedin: z.string().url().optional(),
      tiktok: z.string().url().optional(),
      website: z.string().url().optional(),
    })
    .optional(),
  productRefs: z.array(
    z.object({
      id: z.string().uuid(),
      slug: z.string().min(1),
    })
  ),
  categoryId: z.string().uuid().optional(),
  publishedAt: z.string().datetime().optional(),
  deployId: z.string().optional(),
  preferredLanguage: z.string().max(20).optional(),
  preferredLanguageLabel: z.string().max(80).optional(),
  commerce: commerceSettingsSchema.optional(),
  seo: seoSettingsSchema.optional(),
  analytics: analyticsSettingsSchema.optional(),
  integrations: integrationsSettingsSchema.optional(),
  news: newsSettingsSchema.optional(),
  /** Owner feature toggles; unset commerce page flags inherit free-tier defaults at runtime. */
  featureConsent: featureConsentSchema,
  /** E2E/mock: serve demo catalog without product photos. */
  demoStorefrontNoImages: z.boolean().optional(),
});

export type SiteConfigParsed = z.infer<typeof siteConfigSchema>;

export function parseSiteConfig(input: unknown): SiteConfigParsed {
  return siteConfigSchema.parse(input);
}

export function safeParseSiteConfig(input: unknown) {
  return siteConfigSchema.safeParse(input);
}