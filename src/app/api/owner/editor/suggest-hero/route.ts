import { NextResponse } from 'next/server';
import { aiConfigured, chatCompletion } from '@/lib/server/ai-client';
import { ownerRouteErrorResponse } from '@/lib/server/owner-route-response';
import { assertCanMutateSite } from '@/lib/server/onboarding-guard';
import { PublishAuthError } from '@/lib/server/publish-auth';
import { loadSiteConfigFromDisk } from '@/lib/server/load-site-config';
import { featureConsentAccepted } from '@/lib/commerce/feature-consent';
import {
  aiAllowanceResponse,
  isAiAllowanceError,
  ownerAiAuth,
  refundAfterAiFailureOrRethrow,
  reserveOwnerAiEdit,
} from '@/lib/server/ai-usage-guard';
import { PAGE_HERO_LABELS, type StorefrontPageHeroId } from '@/lib/seo/page-hero-content';
import { ownerSeoPagesForConfig } from '@/lib/seo/page-seo';

export async function POST(request: Request) {
  try {
    const { owner } = await assertCanMutateSite(request);
    if (!owner) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    const config = await loadSiteConfigFromDisk();
    if (!config) return NextResponse.json({ error: 'Site not configured' }, { status: 400 });
    if (!featureConsentAccepted(config, 'ai_assisted_edits')) {
      return NextResponse.json(
        { error: 'Turn on AI-assisted edits under Settings → Feature choices first.' },
        { status: 403 }
      );
    }
    if (!aiConfigured()) {
      return NextResponse.json(
        { error: 'AI suggestions are not configured on this server (missing AI_API_KEY).' },
        { status: 503 }
      );
    }
    const body = (await request.json()) as { pageId: StorefrontPageHeroId };
    const enabled = ownerSeoPagesForConfig(config).filter((p) => p !== 'defaults');
    if (!body.pageId || !enabled.includes(body.pageId)) {
      return NextResponse.json({ error: 'pageId not enabled for this site' }, { status: 400 });
    }
    const label = PAGE_HERO_LABELS[body.pageId] || body.pageId;
    const auth = ownerAiAuth(owner);
    const reservation = await reserveOwnerAiEdit(auth, 'owner_hero_suggest');
    try {
      const { content } = await chatCompletion({
        jsonMode: true,
        system:
          'You write short storefront hero copy in English. Return JSON only: {"heading":"...","subline":"..."}. Heading max 80 chars, subline max 160 chars, friendly and specific to the business.',
        messages: [
          {
            role: 'user',
            content: `Business: ${config.name}. Page: ${label}. Tagline: ${config.tagline || config.description?.slice(0, 120) || 'n/a'}`,
          },
        ],
      });
      const parsed = JSON.parse(content) as { heading?: string; subline?: string };
      return NextResponse.json({
        heading: parsed.heading?.trim() || `${config.name}`,
        subline: parsed.subline?.trim() || '',
      });
    } catch (err) {
      await refundAfterAiFailureOrRethrow(auth.companyId, auth, reservation, err);
    }
  } catch (err) {
    if (err instanceof PublishAuthError) {
      return ownerRouteErrorResponse(err, {
        status: err.status,
        code: 'owner_auth_failed',
        userMessage: err.message,
      });
    }
    if (isAiAllowanceError(err)) return aiAllowanceResponse(err);
    return ownerRouteErrorResponse(err, {
      status: 502,
      code: 'hero_suggest_failed',
      userMessage: 'Suggestion failed',
    });
  }
}