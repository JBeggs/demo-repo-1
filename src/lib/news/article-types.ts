export type NewsSection = {
  slug: string;
  name: string;
  color?: string;
};

export type NewsEditor = {
  slug: string;
  name: string;
};

export type NewsArticleStatus = 'draft' | 'scheduled' | 'published';

export type NewsArticle = {
  id: string;
  /** Tenant id from 3pillars API — used to scope public list responses. */
  company?: string;
  slug: string;
  title: string;
  excerpt: string;
  content: string;
  status: NewsArticleStatus;
  published_at?: string;
  scheduled_at?: string;
  author_name: string;
  author_slug?: string;
  category?: NewsSection;
  tags?: string[];
  hero_image_url?: string;
  is_breaking_news?: boolean;
  is_featured?: boolean;
};

export function slugifyNews(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 80) || 'item';
}

export function parseCommaList(raw?: string): string[] {
  if (!raw?.trim()) return [];
  return raw
    .split(/[,;]+/)
    .map((s) => s.trim())
    .filter(Boolean);
}