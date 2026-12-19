import type { NewsArticle } from './article-types';
import type { SiteConfig } from '@/lib/site-config';

export function newsArticleJsonLd(article: NewsArticle, config: SiteConfig, siteUrl: string) {
  return {
    '@context': 'https://schema.org',
    '@type': 'NewsArticle',
    headline: article.title,
    description: article.excerpt,
    datePublished: article.published_at,
    dateModified: article.published_at,
    author: {
      '@type': 'Person',
      name: article.author_name,
    },
    publisher: {
      '@type': 'Organization',
      name: config.name,
      logo: config.logoUrl ? { '@type': 'ImageObject', url: `${siteUrl}${config.logoUrl}` } : undefined,
    },
    image: article.hero_image_url ? [article.hero_image_url] : undefined,
    articleSection: article.category?.name,
    keywords: article.tags?.join(', '),
    mainEntityOfPage: `${siteUrl}/articles/${article.slug}`,
  };
}

export function googleNewsMeta() {
  return { googleNews: 'enabled' as const };
}