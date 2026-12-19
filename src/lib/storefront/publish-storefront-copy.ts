import type { SiteConfig } from '@/lib/site-config';
import type { StorefrontSiteSettings } from '@/lib/storefront/storefront-settings';

/** Announcement bar text saved at launch — no generic delivery copy when collection-only. */
export function storefrontSettingsForPublish(_params: {
  companyName: string;
  commerce?: SiteConfig['commerce'];
}): StorefrontSiteSettings {
  return {};
}