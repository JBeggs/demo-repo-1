import { NextResponse } from 'next/server';
import { assertCanMutateSite } from '@/lib/server/onboarding-guard';
import { PublishAuthError } from '@/lib/server/publish-auth';
import { serverUpdateArticle } from '@/lib/server/news-backend';
import type { NewsArticle } from '@/lib/news/article-types';
import { ownerRouteErrorResponse } from '@/lib/server/owner-route-response';

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { owner } = await assertCanMutateSite(request);
    if (!owner) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    const { id } = await context.params;
    const body = (await request.json()) as Record<string, unknown>;
    const article = (await serverUpdateArticle(
      owner.accessToken,
      owner.companyId,
      id,
      body
    )) as NewsArticle;
    const composerUrl = `/composer?headline=${encodeURIComponent(article.title)}`;
    return NextResponse.json({ article, composerUrl });
  } catch (err) {
    if (err instanceof PublishAuthError) {
      return ownerRouteErrorResponse(err, {
        status: err.status,
        code: 'owner_auth_failed',
        userMessage: err.message,
      });
    }
    return ownerRouteErrorResponse(err, {
      status: 500,
      code: 'news_update_failed',
      userMessage: 'Update failed',
    });
  }
}