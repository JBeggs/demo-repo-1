import Link from 'next/link';
import { notFound } from 'next/navigation';
import { StorefrontChildPage } from '@/components/storefront/with-storefront';
import { loadSiteConfigFromDisk } from '@/lib/server/load-site-config';
import { loadPublishedArticlesForDisplay } from '@/lib/server/news-list-load';
import { NewsArticlesLoadError } from '@/components/news/news-articles-load-error';
import { NewsEmptyPanel } from '@/components/news/news-empty-panel';

export default async function CategoryPage({ params }: { params: Promise<{ slug: string }> }) {
  const config = await loadSiteConfigFromDisk();
  if (!config || config.siteMode !== 'news') notFound();
  const { slug } = await params;
  const section = config.news?.sections.find((s) => s.slug === slug);
  if (!section) notFound();
  const loaded = await loadPublishedArticlesForDisplay(config.companyId, config.companySlug);
  const brandColor = config.brandColor || '#DC2626';
  if (!loaded.ok) {
    return (
      <StorefrontChildPage activeNav="articles" mainClassName="mx-auto max-w-6xl px-4 py-10">
        <NewsArticlesLoadError message={loaded.message} debugDetail={loaded.debugDetail} />
      </StorefrontChildPage>
    );
  }
  const articles = loaded.articles.filter((a) => a.category?.slug === slug);

  return (
    <StorefrontChildPage activeNav="articles" mainClassName="mx-auto max-w-6xl px-4 py-10">
      <p
        className="text-xs font-semibold uppercase tracking-widest"
        style={{ color: section.color || brandColor }}
      >
        Section
      </p>
      <h1 className="mt-2 text-3xl font-bold">{section.name}</h1>
      {articles.length === 0 ? (
        <div className="mt-8">
          <NewsEmptyPanel
            title="No stories in this section yet"
            body="Publish articles with this category in Newsroom and they will appear here."
          />
        </div>
      ) : (
        <ul className="mt-8 grid gap-6 sm:grid-cols-2">
          {articles.map((a) => (
            <li
              key={a.id}
              className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-5"
            >
              <Link href={`/articles/${a.slug}`} className="group block">
                <p className="text-lg font-semibold group-hover:underline">{a.title}</p>
                {a.excerpt ? (
                  <p className="mt-2 text-sm text-[var(--muted)] line-clamp-3">{a.excerpt}</p>
                ) : null}
                <p className="mt-3 text-xs text-[var(--muted)]">{a.author_name}</p>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </StorefrontChildPage>
  );
}