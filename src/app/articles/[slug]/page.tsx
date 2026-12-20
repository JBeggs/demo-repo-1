import { notFound } from 'next/navigation';
import Link from 'next/link';
import { StorefrontChildPage } from '@/components/storefront/with-storefront';
import { loadSiteConfigFromDisk } from '@/lib/server/load-site-config';
import {
  loadPublishedArticleDetailForDisplay,
  loadPublishedArticlesForDisplay,
} from '@/lib/server/news-list-load';
import { NewsArticlesLoadError } from '@/components/news/news-articles-load-error';
import { ArticleShareRow } from '@/components/news/article-share-row';
import { newsArticleJsonLd } from '@/lib/news/news-seo';
import { NewsArticleHero } from '@/components/news/news-article-hero';
import { NewsCategoryLabel } from '@/components/news/news-category-label';
import { sfString, storefrontLang } from '@/lib/i18n/storefront-ui';

export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const { generateStorefrontArticleMetadata } = await import(
    '@/lib/seo/generate-storefront-page-metadata'
  );
  return generateStorefrontArticleMetadata(slug, '/articles');
}

export default async function NewsArticlePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const config = await loadSiteConfigFromDisk();
  if (!config || config.siteMode !== 'news') notFound();
  const { slug } = await params;
  const loaded = await loadPublishedArticlesForDisplay(config.companyId, config.companySlug);
  if (!loaded.ok) {
    return (
      <StorefrontChildPage activeNav="articles" mainClassName="mx-auto max-w-3xl px-4 py-10">
        <NewsArticlesLoadError message={loaded.message} debugDetail={loaded.debugDetail} />
      </StorefrontChildPage>
    );
  }
  const summary = loaded.articles.find((a) => a.slug === slug);
  if (!summary) notFound();
  const detail = await loadPublishedArticleDetailForDisplay(config.companyId, config.companySlug, slug);
  if (!detail.ok) {
    return (
      <StorefrontChildPage activeNav="articles" mainClassName="mx-auto max-w-3xl px-4 py-10">
        <NewsArticlesLoadError message={detail.message} debugDetail={detail.debugDetail} />
      </StorefrontChildPage>
    );
  }
  if (!detail.article) notFound();
  const article = detail.article;

  const all = loaded.articles;
  const related = all
    .filter((a) => a.id !== article.id && a.category?.slug === article.category?.slug)
    .slice(0, 3);

  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://example.com';
  const articleUrl = `${siteUrl}/articles/${article.slug}`;
  const jsonLd = newsArticleJsonLd(article, config, siteUrl);
  const brandColor = config.brandColor || '#DC2626';
  const lang = storefrontLang(config);

  return (
    <StorefrontChildPage activeNav="articles" mainClassName="mx-auto max-w-3xl px-4 py-10">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <nav className="mb-6 text-sm text-[var(--muted)]" aria-label={sfString(lang, 'breadcrumbAria')}>
        <ol className="flex flex-wrap items-center gap-2">
          <li>
            <Link
              href="/"
              className="inline-flex min-h-6 items-center rounded px-0.5 py-1 hover:text-[var(--foreground)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)]"
            >
              {sfString(lang, 'navHome')}
            </Link>
          </li>
          <li aria-hidden>/</li>
          <li>
            <Link
              href="/articles"
              className="inline-flex min-h-6 items-center rounded px-0.5 py-1 hover:text-[var(--foreground)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)]"
            >
              {sfString(lang, 'navArticles')}
            </Link>
          </li>
          {article.category ? (
            <>
              <li aria-hidden>/</li>
              <li>
                <Link
                  href={`/category/${article.category.slug}`}
                  className="inline-flex min-h-6 items-center rounded px-0.5 py-1 hover:text-[var(--foreground)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)]"
                >
                  {article.category.name}
                </Link>
              </li>
            </>
          ) : null}
        </ol>
      </nav>
      {article.category && (
        <Link href={`/category/${article.category.slug}`} className="inline-block">
          <NewsCategoryLabel
            name={article.category.name}
            color={article.category.color || brandColor}
            className="text-sm"
          />
        </Link>
      )}
      <h1 className="mt-2 break-words text-3xl font-bold leading-snug text-[var(--foreground)] sm:text-4xl">
        {article.title}
      </h1>
      <p className="mt-2 text-sm text-[var(--muted)]">
        <Link href={`/author/${article.author_slug || 'editor'}`} className="hover:underline">
          {article.author_name}
        </Link>
        {' · '}
        {article.published_at
          ? new Date(article.published_at).toLocaleDateString('en-ZA', {
              day: 'numeric',
              month: 'long',
              year: 'numeric',
            })
          : ''}
      </p>
      {article.tags && article.tags.length > 0 && (
        <p className="mt-2 text-sm text-[var(--muted)]">Tags: {article.tags.join(', ')}</p>
      )}
      <NewsArticleHero
        src={article.hero_image_url}
        title={article.title}
        brandColor={brandColor}
        priority
      />
      <div
        className="prose mt-8 max-w-none dark:prose-invert"
        dangerouslySetInnerHTML={{ __html: article.content }}
      />
      <ArticleShareRow title={article.title} url={articleUrl} />
      {related.length > 0 ? (
        <section className="mt-12 border-t border-[var(--border)] pt-8">
          <h2 className="text-lg font-bold">More in {article.category?.name}</h2>
          <ul className="mt-4 space-y-3">
            {related.map((r) => (
              <li key={r.id}>
                <Link href={`/articles/${r.slug}`} className="font-medium hover:underline">
                  {r.title}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </StorefrontChildPage>
  );
}