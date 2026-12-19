import Link from 'next/link';
import { notFound } from 'next/navigation';
import { StorefrontChildPage } from '@/components/storefront/with-storefront';
import { loadSiteConfigFromDisk } from '@/lib/server/load-site-config';
import { loadPublishedArticlesForDisplay } from '@/lib/server/news-list-load';
import { NewsArticlesLoadError } from '@/components/news/news-articles-load-error';

export default async function AuthorPage({ params }: { params: Promise<{ slug: string }> }) {
  const config = await loadSiteConfigFromDisk();
  if (!config || config.siteMode !== 'news') notFound();
  const { slug } = await params;
  const editor = config.news?.editors.find((e) => e.slug === slug);
  const loaded = await loadPublishedArticlesForDisplay(config.companyId, config.companySlug);
  if (!loaded.ok) {
    return (
      <StorefrontChildPage activeNav="articles">
        <NewsArticlesLoadError message={loaded.message} debugDetail={loaded.debugDetail} />
      </StorefrontChildPage>
    );
  }
  const articles = loaded.articles.filter((a) => a.author_slug === slug);
  if (!editor && articles.length === 0) notFound();
  return (
    <StorefrontChildPage activeNav="articles">
      <h1 className="text-3xl font-bold">{editor?.name || articles[0]?.author_name}</h1>
      <ul className="mt-6 space-y-4">
        {articles.map((a) => (
          <li key={a.id}>
            <Link href={`/articles/${a.slug}`} className="font-medium hover:underline">
              {a.title}
            </Link>
          </li>
        ))}
      </ul>
    </StorefrontChildPage>
  );
}