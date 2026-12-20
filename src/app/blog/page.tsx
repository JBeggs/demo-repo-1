import Link from 'next/link';
import { generateStorefrontStaticPageMetadata } from '@/lib/seo/generate-storefront-page-metadata';

export async function generateMetadata() {
  return generateStorefrontStaticPageMetadata('blog', '/blog');
}
import { StorefrontChildPage } from '@/components/storefront/with-storefront';
import { loadPublishedArticlesForDisplay } from '@/lib/server/news-list-load';
import { NewsArticlesLoadError } from '@/components/news/news-articles-load-error';
import { notFound } from 'next/navigation';
import { loadSiteConfigFromDisk } from '@/lib/server/load-site-config';
import { articlesPromoEnabled } from '@/lib/storefront/storefront-site';
import { PolicyPageHero } from '@/components/storefront/house/policy-page-hero';

export default async function BlogPage() {
  const config = await loadSiteConfigFromDisk();
  if (!config || !articlesPromoEnabled(config)) notFound();
  const loaded = await loadPublishedArticlesForDisplay(config.companyId, config.companySlug);

  return (
    <StorefrontChildPage activeNav="blog" mainClassName="mx-auto max-w-3xl px-4 py-10">
      <PolicyPageHero pageId="blog" />
      {!loaded.ok ? (
        <div className="mt-6">
          <NewsArticlesLoadError message={loaded.message} debugDetail={loaded.debugDetail} />
        </div>
      ) : null}
      {loaded.ok && loaded.articles.length === 0 ? (
        <p className="text-[var(--muted)]">No posts yet.</p>
      ) : loaded.ok ? (
        <div className="space-y-6">
          {loaded.articles.map((post) => (
            <article key={post.id} className="border-b border-[var(--border)] pb-6">
              <h2 className="text-xl font-semibold">
                <Link href={`/blog/${post.slug}`} className="hover:underline">
                  {post.title}
                </Link>
              </h2>
              {post.excerpt && <p className="mt-2 text-[var(--muted)]">{post.excerpt}</p>}
            </article>
          ))}
        </div>
      ) : null}
    </StorefrontChildPage>
  );
}