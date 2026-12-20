import type { CommerceSettings } from '@/lib/site-config-commerce';

/** Cart and checkout pages are available when card checkout or enquiry handoff is on. */
export function storefrontCartEnabled(settings: Pick<
  CommerceSettings,
  'onlineCheckoutEnabled' | 'whatsappEmailEnquiriesEnabled'
>): boolean {
  return Boolean(settings.onlineCheckoutEnabled || settings.whatsappEmailEnquiriesEnabled);
}

export function enquiryCheckoutOnly(settings: Pick<
  CommerceSettings,
  'onlineCheckoutEnabled' | 'whatsappEmailEnquiriesEnabled'
>): boolean {
  return Boolean(settings.whatsappEmailEnquiriesEnabled && !settings.onlineCheckoutEnabled);
}