import Link from 'next/link';
import { StorefrontProviders } from '@/components/storefront/storefront-providers';
import { StorefrontFrame } from '@/components/storefront/storefront-frame';
import { ArticleShareRow } from '@/components/news/article-share-row';
import { newsDemoArticles, newsDemoConfig } from '@/lib/storefront/news-demo-fixture';

const article = newsDemoArticles[0];

export default function DemoNewsArticlePage() {
  const siteUrl = 'https://riverside-demo.test';
  const articleUrl = `${siteUrl}/articles/${article.slug}`;
  return (
    <StorefrontProviders>
      <StorefrontFrame config={newsDemoConfig} activeNav="articles" mainClassName="mx-auto max-w-3xl px-4 py-10">
        <Link href="/demo-news" className="text-sm font-medium" style={{ color: newsDemoConfig.brandColor }}>
          ← Home
        </Link>
        <p className="mt-4 text-sm font-semibold uppercase" style={{ color: article.category?.color }}>
          {article.category?.name}
        </p>
        <h1 className="mt-2 text-4xl font-bold">{article.title}</h1>
        <p className="mt-2 text-sm text-[var(--muted)]">
          {article.author_name} · {new Date(article.published_at!).toLocaleDateString('en-ZA')}
        </p>
        {article.tags && article.tags.length > 0 && (
          <p className="mt-2 text-sm text-[var(--muted)]">Tags: {article.tags.join(', ')}</p>
        )}
        {article.hero_image_url && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={article.hero_image_url} alt="" className="mt-6 w-full rounded-xl object-cover" />
        )}
        <div
          className="prose mt-8 max-w-none"
          dangerouslySetInnerHTML={{ __html: article.content }}
        />
        <ArticleShareRow title={article.title} url={articleUrl} />
      </StorefrontFrame>
    </StorefrontProviders>
  );
}