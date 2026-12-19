import { z } from 'zod';

export const paymentProviderSchema = z.enum(['payfast', 'yoco', 'cash']);

export const commerceSettingsSchema = z.object({
  paymentProviders: z.array(paymentProviderSchema).default(['cash']),
  flatRateShippingZar: z.number().min(0).default(0),
  collectionEnabled: z.boolean().default(true),
  /** When true, checkout calls backend Courier Guy quote APIs (requires backend keys). */
  courierGuyRates: z.boolean().default(false),
  /** Card/checkout flows (Yoco/PayFast). False on Free — enquiry/WhatsApp instead. */
  onlineCheckoutEnabled: z.boolean().default(false),
  /** Cart + checkout with WhatsApp/email order handoff (no card payment). */
  whatsappEmailEnquiriesEnabled: z.boolean().default(false),
});

export const seoSettingsSchema = z.object({
  siteTitle: z.string().max(70).optional(),
  metaDescription: z.string().max(160).optional(),
  ogImageUrl: z.string().optional(),
  twitterHandle: z.string().max(40).optional(),
  noIndex: z.boolean().default(false),
});

export const analyticsSettingsSchema = z.object({
  vercelAnalytics: z.boolean().default(false),
  /** Owner GA4 measurement ID (stored in backend overlay). */
  googleAnalyticsMeasurementId: z
    .string()
    .max(20)
    .refine((v) => v === '' || /^G-[A-Z0-9]+$/.test(v), {
      message: 'Measurement ID must look like G-XXXXXXXXXX',
    })
    .optional(),
});

/** Providers the site builder used to offer. They are gone; a saved config that still names one is read as 'none' (the signup stays off until the owner picks 'backend'). */
export const LEGACY_NEWSLETTER_PROVIDERS = ['brevo', 'mailchimp'] as const;

export function isLegacyNewsletterProvider(value: unknown): boolean {
  return (LEGACY_NEWSLETTER_PROVIDERS as readonly unknown[]).includes(value);
}

export const newsletterProviderSchema = z.enum(['none', 'backend'], {
  error: 'Newsletter provider must be "none" or "backend".',
});

export const integrationsSettingsSchema = z.object({
  calcomUrl: z.string().max(500).optional(),
  newsletterProvider: z.preprocess(
    (v) => (isLegacyNewsletterProvider(v) ? 'none' : v),
    newsletterProviderSchema.default('none')
  ),
});

export type CommerceSettings = z.infer<typeof commerceSettingsSchema>;
export type SeoSettings = z.infer<typeof seoSettingsSchema>;
export type AnalyticsSettings = z.infer<typeof analyticsSettingsSchema>;
export type IntegrationsSettings = z.infer<typeof integrationsSettingsSchema>;

export function defaultCommerceSettings(): CommerceSettings {
  return commerceSettingsSchema.parse({});
}

export function mergeCommerceSettings(
  input?: Partial<CommerceSettings> | null
): CommerceSettings {
  return commerceSettingsSchema.parse({ ...(input || {}) });
}

export function mergeSeoSettings(input?: Partial<SeoSettings> | null): SeoSettings {
  return seoSettingsSchema.parse({ ...(input || {}) });
}

export function mergeAnalyticsSettings(
  input?: Partial<AnalyticsSettings> | null
): AnalyticsSettings {
  return analyticsSettingsSchema.parse({ ...(input || {}) });
}

export function mergeIntegrationsSettings(
  input?: Partial<IntegrationsSettings> | null
): IntegrationsSettings {
  return integrationsSettingsSchema.parse({ ...(input || {}) });
}