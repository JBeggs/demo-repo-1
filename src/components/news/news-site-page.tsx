import { loadSiteConfigFromDisk } from '@/lib/server/load-site-config';
import { notFound } from 'next/navigation';
import { StorefrontChildPage } from '@/components/storefront/with-storefront';
import { NewsHomeView } from './news-home';
import { loadPublishedArticlesForDisplay } from '@/lib/server/news-list-load';
import { NewsArticlesLoadError } from './news-articles-load-error';

export async function NewsSiteHomePage() {
  const config = await loadSiteConfigFromDisk();
  const { showNewsPublisherSite } = await import('@/lib/commerce/resolve-storefront');
  if (!config || !showNewsPublisherSite(config)) notFound();
  const loaded = await loadPublishedArticlesForDisplay(config.companyId, config.companySlug);
  return (
    <StorefrontChildPage activeNav="home" mainClassName="mx-auto max-w-6xl px-4 py-8">
      {!loaded.ok ? (
        <NewsArticlesLoadError message={loaded.message} debugDetail={loaded.debugDetail} />
      ) : (
        <NewsHomeView
          config={config}
          articles={loaded.articles}
          breakingHeadline={config.news?.breakingHeadline}
        />
      )}
    </StorefrontChildPage>
  );
}