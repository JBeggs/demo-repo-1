export const dynamic = 'force-dynamic';

import Link from 'next/link';
import { notFound } from 'next/navigation';
import { StorefrontChildPage } from '@/components/storefront/with-storefront';
import { loadSiteConfigFromDisk } from '@/lib/server/load-site-config';
import { loadPublishedArticlesForDisplay } from '@/lib/server/news-list-load';
import { NewsArticlesLoadError } from '@/components/news/news-articles-load-error';
import { PolicyPageHero } from '@/components/storefront/house/policy-page-hero';

export default async function AllArticlesPage() {
  const config = await loadSiteConfigFromDisk();
  if (!config || config.siteMode !== 'news') notFound();
  const loaded = await loadPublishedArticlesForDisplay(config.companyId, config.companySlug);
  return (
    <StorefrontChildPage activeNav="articles">
      <PolicyPageHero pageId="blog" />
      {!loaded.ok ? (
        <div className="mt-6">
          <NewsArticlesLoadError message={loaded.message} debugDetail={loaded.debugDetail} />
        </div>
      ) : (
      <ul className="mt-6 divide-y divide-[var(--border)]">
        {loaded.articles.map((a) => (
          <li key={a.id} className="py-4">
            <Link href={`/articles/${a.slug}`} className="text-lg font-medium hover:underline">
              {a.title}
            </Link>
            <p className="text-sm text-[var(--muted)]">{a.excerpt}</p>
          </li>
        ))}
      </ul>
      )}
    </StorefrontChildPage>
  );
}