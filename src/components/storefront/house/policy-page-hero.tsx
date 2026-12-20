import { loadSiteConfigFromDisk } from '@/lib/server/load-site-config';
import {
  resolveStorefrontPageHero,
  type StorefrontPageHeroId,
} from '@/lib/seo/page-hero-content';
import { StorefrontPageHero } from '@/components/storefront/house/storefront-page-hero';

export async function PolicyPageHero({ pageId }: { pageId: StorefrontPageHeroId }) {
  const config = await loadSiteConfigFromDisk();
  if (!config) return null;
  const hero = resolveStorefrontPageHero(config, pageId);
  return <StorefrontPageHero config={config} hero={hero} variant="compact" />;
}