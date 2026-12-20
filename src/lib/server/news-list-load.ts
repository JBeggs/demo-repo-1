import type { NewsArticle } from '@/lib/news/article-types';
import { nonEmptyErrorMessage } from './ai-client';
import {
  serverGetPublishedArticleDetail,
  serverListPublishedArticles,
} from './news-backend';
import { showDebugErrorsEnabled } from './show-debug-errors';

export type PublishedArticlesLoadResult =
  | { ok: true; articles: NewsArticle[] }
  | { ok: false; message: string; debugDetail: string | null };

export async function loadPublishedArticlesForDisplay(
  companyId: string,
  companySlug: string
): Promise<PublishedArticlesLoadResult> {
  try {
    const articles = await serverListPublishedArticles(companyId, companySlug);
    return { ok: true, articles };
  } catch (err) {
    const message = nonEmptyErrorMessage(err, 'Could not load articles.');
    return {
      ok: false,
      message,
      debugDetail: showDebugErrorsEnabled() ? message : null,
    };
  }
}
export type PublishedArticleDetailResult =
  | { ok: true; article: NewsArticle | null }
  | { ok: false; message: string; debugDetail: string | null };

export async function loadPublishedArticleDetailForDisplay(
  companyId: string,
  companySlug: string,
  slug: string
): Promise<PublishedArticleDetailResult> {
  try {
    const article = await serverGetPublishedArticleDetail(companyId, companySlug, slug);
    return { ok: true, article };
  } catch (err) {
    const message = nonEmptyErrorMessage(err, 'Could not load article.');
    return {
      ok: false,
      message,
      debugDetail: showDebugErrorsEnabled() ? message : null,
    };
  }
}
