import Script from 'next/script';
import { loadSiteConfigFromDisk } from '@/lib/server/load-site-config';
import { generateStorefrontStaticPageMetadata } from '@/lib/seo/generate-storefront-page-metadata';
import { organizationJsonLd } from '@/lib/seo/page-seo';
import { StorefrontPage } from '@/components/storefront/with-storefront';
import { NewsSiteHomePage } from '@/components/news/news-site-page';
import { showNewsPublisherSite } from '@/lib/commerce/resolve-storefront';

export const dynamic = 'force-dynamic';

export async function generateMetadata() {
  return generateStorefrontStaticPageMetadata('home', '/');
}

export default async function HomePage() {
  const config = await loadSiteConfigFromDisk();
  const orgLd = config ? organizationJsonLd(config) : null;
  if (config && showNewsPublisherSite(config)) {
    return (
      <>
        {orgLd ? (
          <Script
            id="org-jsonld"
            type="application/ld+json"
            dangerouslySetInnerHTML={{ __html: JSON.stringify(orgLd) }}
          />
        ) : null}
        <NewsSiteHomePage />
      </>
    );
  }
  return (
    <>
      {orgLd ? (
        <Script
          id="org-jsonld"
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(orgLd) }}
        />
      ) : null}
      <StorefrontPage view="home" />
    </>
  );
}