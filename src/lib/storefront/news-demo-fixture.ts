import { buildSiteConfig } from '@/lib/site-config';
import { mergeSeoSettings } from '@/lib/site-config-commerce';
import type { NewsArticle } from '@/lib/news/article-types';

const demoCompany = {
  id: '00000000-0000-4000-8000-000000000901',
  slug: 'riverside-demo',
  name: 'Riverside Herald Demo',
  email: 'news@riverside.test',
  description: 'Local news for the valley.',
  brand_color: '#B91C1C',
  logo_url: '/images/brand/logo.png',
};

export const newsDemoConfig = buildSiteConfig({
  company: demoCompany,
  siteMode: 'news',
  layout: 'modern',
  brandColor: '#B91C1C',
  secondaryColor: '#1E3A8A',
  tagline: 'Trusted local journalism',
  about: 'Demo news site for screenshots.',
  productRefs: [],
  news: {
    coverageAreas: 'Riverside Valley, Hillcrest & surrounds',
    sections: [
      { slug: 'local', name: 'Local', color: '#B91C1C' },
      { slug: 'sport', name: 'Sport', color: '#2563EB' },
      { slug: 'business', name: 'Business', color: '#059669' },
    ],
    editors: [
      { slug: 'jody-beggs', name: 'Jody Beggs' },
      { slug: 'news-desk', name: 'News Desk' },
    ],
    breakingHeadline: 'Council approves new community hall hours',
  },
  seo: mergeSeoSettings({ ogImageUrl: '/images/brand/hero-banner.png' }),
});

export const newsDemoArticles: NewsArticle[] = [
  {
    id: '1',
    slug: 'community-hall-hours',
    title: 'Council approves new community hall hours',
    excerpt: 'Extended evening access for youth programmes wins unanimous vote.',
    content:
      '<p>The municipal council voted unanimously to extend community hall opening hours on weeknights, a move welcomed by local sports clubs.</p><p>Residents may book the hall via the new online form.</p>',
    status: 'published',
    published_at: new Date().toISOString(),
    author_name: 'Jody Beggs',
    author_slug: 'jody-beggs',
    category: { slug: 'local', name: 'Local', color: '#B91C1C' },
    tags: ['council', 'community'],
    hero_image_url: 'https://placehold.co/1200x630/1f2633/a9b6c8/png?text=Community+Hall',
    is_breaking_news: true,
    is_featured: true,
  },
  {
    id: '2',
    slug: 'schools-rugby-finals',
    title: 'Schools rugby finals draw announced',
    excerpt: 'Valley high schools face off Saturday at Riverside Stadium.',
    content: '<p>The draw for the inter-schools rugby finals has been released.</p>',
    status: 'published',
    published_at: new Date(Date.now() - 86400000).toISOString(),
    author_name: 'News Desk',
    author_slug: 'news-desk',
    category: { slug: 'sport', name: 'Sport', color: '#2563EB' },
    tags: ['rugby', 'schools'],
    is_featured: false,
  },
];