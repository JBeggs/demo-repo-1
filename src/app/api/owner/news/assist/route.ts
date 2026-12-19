import { NextResponse } from 'next/server';
import { assertCanMutateSite } from '@/lib/server/onboarding-guard';
import { PublishAuthError } from '@/lib/server/publish-auth';
import { ownerRouteErrorResponse } from '@/lib/server/owner-route-response';
import { aiAllowanceResponse, isAiAllowanceError } from '@/lib/server/ai-usage-guard';

/** Template assist only — no Gemini yet; do not meter AI allowance until a real model call exists. */
export async function POST(request: Request) {
  try {
    const { owner } = await assertCanMutateSite(request);
    if (!owner) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    const body = (await request.json()) as { brief: string; tone?: string };
    const draft = `**${body.brief.slice(0, 80)}**\n\n${body.brief}\n\n(Local news draft — expand with quotes and context. Tone: ${body.tone || 'clear, community-focused'})`;
    return NextResponse.json({
      title: body.brief.split(/[.!?]/)[0]?.trim().slice(0, 120) || 'Story draft',
      content: `<p>${draft.replace(/\n\n/g, '</p><p>')}</p>`,
      excerpt: body.brief.slice(0, 200),
    });
  } catch (err) {
    if (isAiAllowanceError(err)) return aiAllowanceResponse(err);
    if (err instanceof PublishAuthError) {
      return ownerRouteErrorResponse(err, {
        status: err.status,
        code: 'owner_auth_failed',
        userMessage: err.message,
      });
    }
    return ownerRouteErrorResponse(err, {
      status: 502,
      code: 'news_assist_failed',
      userMessage: 'Assist failed',
    });
  }
}