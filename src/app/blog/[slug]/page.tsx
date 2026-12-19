import { notFound } from 'next/navigation';
import { generateStorefrontArticleMetadata } from '@/lib/seo/generate-storefront-page-metadata';

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  return generateStorefrontArticleMetadata(slug, '/blog');
}
import Link from 'next/link';
import { StorefrontChildPage } from '@/components/storefront/with-storefront';
import { loadSiteConfigFromDisk } from '@/lib/server/load-site-config';

export default async function BlogPostPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const config = await loadSiteConfigFromDisk();
  if (!config) notFound();
  const { slug } = await params;

  const { loadPublishedArticlesForDisplay, loadPublishedArticleDetailForDisplay } = await import('@/lib/server/news-list-load');
  const { NewsArticlesLoadError } = await import('@/components/news/news-articles-load-error');
  const loaded = await loadPublishedArticlesForDisplay(config.companyId, config.companySlug);
  if (!loaded.ok) {
    return (
      <StorefrontChildPage activeNav="blog" mainClassName="mx-auto max-w-3xl px-4 py-10">
        <NewsArticlesLoadError message={loaded.message} debugDetail={loaded.debugDetail} />
      </StorefrontChildPage>
    );
  }
  if (!loaded.articles.some((p) => p.slug === slug)) notFound();
  const detail = await loadPublishedArticleDetailForDisplay(config.companyId, config.companySlug, slug);
  if (!detail.ok) {
    return (
      <StorefrontChildPage activeNav="blog" mainClassName="mx-auto max-w-3xl px-4 py-10">
        <NewsArticlesLoadError message={detail.message} debugDetail={detail.debugDetail} />
      </StorefrontChildPage>
    );
  }
  if (!detail.article) notFound();
  const post = detail.article;

  return (
    <StorefrontChildPage activeNav="blog" mainClassName="mx-auto max-w-3xl px-4 py-10">
      <Link href="/blog" className="text-sm font-medium" style={{ color: config.brandColor }}>
        ← Blog
      </Link>
      <h1 className="mt-4 text-3xl font-bold text-[var(--foreground)]">{post.title}</h1>
      <div
        className="prose mt-8 max-w-none"
        dangerouslySetInnerHTML={{ __html: post.content || `<p>${post.excerpt || ''}</p>` }}
      />
    </StorefrontChildPage>
  );
}