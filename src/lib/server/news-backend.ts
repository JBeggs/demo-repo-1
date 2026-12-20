import { randomUUID } from 'crypto';
import { cookies } from 'next/headers';
import type { NewsArticle, NewsArticleStatus, NewsSection } from '@/lib/news/article-types';
import { slugifyNews } from '@/lib/news/article-types';
import { mockApiEnabled } from './mock-backend';
import { e2eTestRoutesAllowed } from './e2e-test-routes';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'https://3pillars.pythonanywhere.com/api';

export function newsTenantHeaders(companyId: string, companySlug: string): Record<string, string> {
  return {
    'X-Company-Id': companyId,
    'X-Company-Slug': companySlug,
  };
}

/** Set when published-article list runs (e2e helpers only). */
export let e2eLastPublishedListTenantHeaders: Record<string, string> | null = null;

export const E2E_NEWS_LIST_FORCE_COOKIE = 'e2e_news_list_force';

/**
 * The force-error helper is only for the mock e2e run. Same gate as the other e2e helpers
 * (mock backend + E2E_TEST_HELPERS), so it is off in production even if E2E_TEST_HELPERS is set.
 */
export function e2eNewsListHelpersEnabled(): boolean {
  return e2eTestRoutesAllowed();
}

export async function getE2eForceNewsListHttpStatus(): Promise<number | null> {
  if (!e2eNewsListHelpersEnabled()) return null;
  const jar = await cookies();
  const raw = jar.get(E2E_NEWS_LIST_FORCE_COOKIE)?.value;
  const status = raw ? Number(raw) : NaN;
  return Number.isFinite(status) && status >= 400 ? status : null;
}

function recordE2eNewsListHeaders(companyId: string, companySlug: string) {
  if (process.env.NEXT_PUBLIC_E2E_TEST_HELPERS === 'true') {
    e2eLastPublishedListTenantHeaders = newsTenantHeaders(companyId, companySlug);
  }
}

async function apiFetch<T>(
  path: string,
  init: RequestInit & { accessToken?: string; companyId?: string; companySlug?: string } = {}
): Promise<T> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(init.headers as Record<string, string>),
  };
  if (init.accessToken) headers.Authorization = `Bearer ${init.accessToken}`;
  if (init.companyId) {
    headers['X-Company-Id'] = init.companyId;
    if (init.companySlug) headers['X-Company-Slug'] = init.companySlug;
  }
  const res = await fetch(`${API_BASE_URL}${path}`, { ...init, headers });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(typeof data === 'object' && data && 'detail' in data ? String((data as { detail: unknown }).detail) : res.statusText);
  if (data && typeof data === 'object' && 'data' in data) return (data as { data: T }).data;
  return data as T;
}

const mockCategories: { id: string; slug: string; name: string; color?: string }[] = [];
const mockArticles: NewsArticle[] = [];

export function mockNewsReset() {
  mockCategories.length = 0;
  mockArticles.length = 0;
}

/** Load fixture articles for local screenshots / QA (does not run on publish). */
export function mockLoadPublishedArticles(articles: NewsArticle[], sections?: NewsSection[]) {
  mockArticles.length = 0;
  mockArticles.push(...articles.map((a) => ({ ...a })));
  if (sections?.length) {
    mockCategories.length = 0;
    for (const s of sections) {
      mockCategories.push({
        id: randomUUID(),
        slug: s.slug,
        name: s.name,
        color: s.color,
      });
    }
  }
}

export async function serverEnsureNewsCategories(
  accessToken: string,
  companyId: string,
  sections: NewsSection[]
) {
  if (mockApiEnabled()) {
    for (const s of sections) {
      if (!mockCategories.some((c) => c.slug === s.slug)) {
        mockCategories.push({
          id: randomUUID(),
          slug: s.slug,
          name: s.name,
          color: s.color,
        });
      }
    }
    return mockCategories;
  }
  for (const s of sections) {
    try {
      await apiFetch('/news/categories/', {
        method: 'POST',
        accessToken,
        companyId,
        body: JSON.stringify({ slug: s.slug, name: s.name, color: s.color }),
      });
    } catch {
      /* category may exist */
    }
  }
  const list = await serverListNewsCategories(accessToken, companyId);
  return list;
}

export async function serverListNewsCategories(accessToken: string, companyId: string) {
  if (mockApiEnabled()) return mockCategories;
  const payload = await apiFetch<unknown>('/news/categories/', { accessToken, companyId });
  if (Array.isArray(payload)) return payload as { id: string; slug: string; name: string; color?: string }[];
  if (payload && typeof payload === 'object' && 'results' in payload) {
    return (payload as { results: { id: string; slug: string; name: string }[] }).results;
  }
  return [];
}

type ArticleWriteBody = {
  title: string;
  content: string;
  excerpt?: string;
  status: NewsArticleStatus;
  category_id?: string;
  category_slug?: string;
  author_name?: string;
  tags?: string[];
  hero_image_url?: string;
  published_at?: string;
  scheduled_at?: string;
  is_breaking_news?: boolean;
  is_featured?: boolean;
};

function mockWriteArticle(body: ArticleWriteBody, existingId?: string): NewsArticle {
  const id = existingId || randomUUID();
  const slug = slugifyNews(body.title);
  const cat = body.category_slug
    ? mockCategories.find((c) => c.slug === body.category_slug)
    : mockCategories[0];
  const row: NewsArticle = {
    id,
    slug,
    title: body.title,
    content: body.content,
    excerpt: body.excerpt || body.content.replace(/<[^>]+>/g, '').slice(0, 200),
    status: body.status,
    published_at:
      body.status === 'published'
        ? body.published_at || new Date().toISOString()
        : body.published_at,
    scheduled_at: body.scheduled_at,
    author_name: body.author_name || 'Editor',
    author_slug: slugifyNews(body.author_name || 'editor'),
    category: cat ? { slug: cat.slug, name: cat.name, color: cat.color } : undefined,
    tags: body.tags,
    hero_image_url: body.hero_image_url,
    is_breaking_news: body.is_breaking_news,
    is_featured: body.is_featured,
  };
  const idx = mockArticles.findIndex((a) => a.id === id);
  if (idx >= 0) mockArticles[idx] = row;
  else mockArticles.push(row);
  return row;
}

export async function serverCreateArticle(
  accessToken: string,
  companyId: string,
  body: ArticleWriteBody
) {
  if (mockApiEnabled()) return mockWriteArticle(body);
  return apiFetch('/news/articles/', {
    method: 'POST',
    accessToken,
    companyId,
    body: JSON.stringify(body),
  });
}

export async function serverUpdateArticle(
  accessToken: string,
  companyId: string,
  articleId: string,
  body: Partial<ArticleWriteBody>
) {
  if (mockApiEnabled()) {
    const prev = mockArticles.find((a) => a.id === articleId);
    if (!prev) throw new Error('Article not found');
    return mockWriteArticle(
      {
        title: body.title ?? prev.title,
        content: body.content ?? prev.content,
        excerpt: body.excerpt ?? prev.excerpt,
        status: body.status ?? prev.status,
        category_slug: body.category_slug ?? prev.category?.slug,
        author_name: body.author_name ?? prev.author_name,
        tags: body.tags ?? prev.tags,
        hero_image_url: body.hero_image_url ?? prev.hero_image_url,
        published_at: body.published_at ?? prev.published_at,
        scheduled_at: body.scheduled_at ?? prev.scheduled_at,
        is_breaking_news: body.is_breaking_news ?? prev.is_breaking_news,
        is_featured: body.is_featured ?? prev.is_featured,
      },
      articleId
    );
  }
  return apiFetch(`/news/articles/${articleId}/`, {
    method: 'PATCH',
    accessToken,
    companyId,
    body: JSON.stringify(body),
  });
}

export async function serverListOwnerArticles(accessToken: string, companyId: string) {
  if (mockApiEnabled()) return [...mockArticles];
  const { normalizeApiList } = await import('./normalize-api-list');
  const payload = await apiFetch<unknown>('/news/articles/', { accessToken, companyId });
  return normalizeApiList<NewsArticle>(payload);
}

async function ensureMockNewsDemoCatalog() {
  if (!mockApiEnabled() || mockArticles.length > 0) return;
  const { newsDemoArticles, newsDemoConfig } = await import('@/lib/storefront/news-demo-fixture');
  mockLoadPublishedArticles(newsDemoArticles, newsDemoConfig.news?.sections);
}

function articleMatchesTenant(article: NewsArticle, companyId: string): boolean {
  if (!article.company) return true;
  return article.company === companyId;
}

/**
 * Public storefront article list. There is no slug-scoped public articles route in the API
 * (only `/api/v1/public/{company_slug}/products/` etc.). Unauthenticated GET
 * `/api/news/articles/` returns a cross-tenant page and ignores `X-Company-Id` and `company`
 * query params until Django `news_articles_list` (ArticleViewSet.list) filters by tenant.
 */
export async function serverListPublishedArticles(companyId: string, companySlug: string) {
  recordE2eNewsListHeaders(companyId, companySlug);
  const forcedListStatus = await getE2eForceNewsListHttpStatus();
  if (forcedListStatus) {
    throw new Error(`Backend returned ${forcedListStatus} for /news/articles/.`);
  }
  if (mockApiEnabled()) {
    await ensureMockNewsDemoCatalog();
    return mockArticles.filter((a) => a.status === 'published');
  }
  const { normalizeApiList } = await import('./normalize-api-list');
  const collected: NewsArticle[] = [];
  let nextUrl: string | null =
    `${API_BASE_URL}/news/articles/?status=published&company=${encodeURIComponent(companyId)}`;
  const maxPages = 30;
  let pages = 0;
  while (nextUrl && pages < maxPages) {
    pages += 1;
    const path = new URL(nextUrl).pathname + new URL(nextUrl).search;
    const res = await fetch(nextUrl, {
      headers: newsTenantHeaders(companyId, companySlug),
      next: { revalidate: 300 },
    });
    if (!res.ok) {
      throw new Error(`Backend returned ${res.status} for ${path}.`);
    }
    const data: unknown = await res.json().catch(() => {
      throw new Error(`Backend returned invalid JSON for ${path}.`);
    });
    const pageRows = normalizeApiList<NewsArticle>(data);
    for (const row of pageRows) {
      if (row.status === 'published' && articleMatchesTenant(row, companyId)) {
        collected.push(row);
      }
    }
    if (data && typeof data === 'object' && 'next' in data) {
      const n = (data as { next: unknown }).next;
      nextUrl = typeof n === 'string' && n.length > 0 ? n : null;
    } else {
      nextUrl = null;
    }
  }
  return collected;
}

export async function serverGetPublishedArticleBySlug(
  companyId: string,
  companySlug: string,
  slug: string
) {
  const posts = await serverListPublishedArticles(companyId, companySlug);
  return posts.find((p) => p.slug === slug) ?? null;
}

/**
 * Public article detail. The published list (`/api/news/articles/`) has no `content` field,
 * so the article page loads the body from `/api/news/articles/{id}/`.
 */
export async function serverGetPublishedArticleDetail(
  companyId: string,
  companySlug: string,
  slug: string
): Promise<NewsArticle | null> {
  const summary = await serverGetPublishedArticleBySlug(companyId, companySlug, slug);
  if (!summary) return null;
  if (mockApiEnabled()) return summary;
  const path = `/news/articles/${encodeURIComponent(summary.id)}/`;
  const res = await fetch(`${API_BASE_URL}${path}`, {
    headers: newsTenantHeaders(companyId, companySlug),
    next: { revalidate: 300 },
  });
  if (!res.ok) {
    throw new Error(`Backend returned ${res.status} for ${path}.`);
  }
  const detail = (await res.json().catch(() => {
    throw new Error(`Backend returned invalid JSON for ${path}.`);
  })) as NewsArticle;
  if (typeof detail.content !== 'string') {
    throw new Error(`Backend returned no article content for ${path}.`);
  }
  return { ...summary, ...detail };
}

export function mockSeedWelcomeArticle(params: {
  publicationName: string;
  coverage: string;
  editorName: string;
  heroUrl?: string;
}) {
  const section = mockCategories[0];
  mockWriteArticle({
    title: `Welcome to ${params.publicationName}`,
    content: `<p>Your new local news site is live. We cover ${params.coverage}. Stories from <strong>${params.editorName}</strong> and the team will appear here.</p>`,
    excerpt: `Coverage for ${params.coverage}.`,
    status: 'published',
    author_name: params.editorName,
    category_slug: section?.slug,
    hero_image_url: params.heroUrl,
    is_featured: true,
  });
}