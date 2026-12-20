import { NextResponse } from 'next/server';
import { aiConfigured, chatCompletion } from '@/lib/server/ai-client';
import { ownerRouteErrorResponse } from '@/lib/server/owner-route-response';
import { assertCanMutateSite } from '@/lib/server/onboarding-guard';
import { PublishAuthError } from '@/lib/server/publish-auth';
import { loadSiteConfigFromDisk } from '@/lib/server/load-site-config';
import { serverListProducts } from '@/lib/server/backend-server';
import { defaultProductSeoDescription, resolveProductSeo } from '@/lib/seo/page-seo';
import { featureConsentAccepted } from '@/lib/commerce/feature-consent';
import {
  aiAllowanceResponse,
  isAiAllowanceError,
  ownerAiAuth,
  refundAfterAiFailureOrRethrow,
  reserveOwnerAiEdit,
} from '@/lib/server/ai-usage-guard';
import {
  defaultDescriptionForPage,
  defaultTitleForPage,
  type OwnerSeoPageId,
} from '@/lib/seo/page-seo';

const PAGE_LABELS: Record<string, string> = {
  home: 'Home page',
  shop: 'Shop / products listing',
  about: 'About page',
  contact: 'Contact page',
  faq: 'FAQ page',
  shipping: 'Shipping information',
  returns: 'Returns policy',
  privacy: 'Privacy policy',
  terms: 'Terms of service',
  blog: 'Blog / articles',
};

export async function POST(request: Request) {
  try {
    const { owner } = await assertCanMutateSite(request);
    if (!owner) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    const config = await loadSiteConfigFromDisk();
    if (!config) {
      return ownerRouteErrorResponse(new Error('Site not configured'), {
        status: 400,
        code: 'site_not_configured',
        userMessage: 'Site not configured',
      });
    }
    if (!featureConsentAccepted(config, 'ai_assisted_edits')) {
      return ownerRouteErrorResponse(new Error('ai_assisted_edits consent not accepted'), {
        status: 403,
        code: 'ai_consent_required',
        userMessage: 'Turn on AI-assisted edits under Settings → Feature choices first.',
      });
    }
    if (!aiConfigured()) {
      return ownerRouteErrorResponse(new Error('AI_API_KEY is not set'), {
        status: 503,
        code: 'ai_not_configured',
        userMessage: 'AI suggestions are not configured on this server (missing AI_API_KEY).',
      });
    }
    let body: { pageId?: OwnerSeoPageId; productId?: string };
    try {
      body = (await request.json()) as typeof body;
    } catch (parseErr) {
      return ownerRouteErrorResponse(parseErr, {
        status: 400,
        code: 'invalid_body',
        userMessage: 'Invalid JSON body',
      });
    }
    if (body.productId) {
      const products = await serverListProducts(owner.accessToken, owner.companyId);
      const product = products.find((p) => p.id === body.productId) as
        | (typeof products)[number] & { price?: string; description?: string }
        | undefined;
      if (!product) {
        return ownerRouteErrorResponse(new Error(`Product not found: ${body.productId}`), {
          status: 404,
          code: 'product_not_found',
          userMessage: 'Product not found',
        });
      }
      const auth = ownerAiAuth(owner);
      const reservation = await reserveOwnerAiEdit(auth, 'owner_seo_suggest');
      try {
        const resolved = resolveProductSeo(config, {
          id: product.id,
          name: product.name,
          description: product.description,
          price: product.price,
          image: 'image' in product ? String((product as { image?: string }).image || '') : '',
        });
        const { content } = await chatCompletion({
          jsonMode: true,
          system:
            'You write concise SEO titles and meta descriptions for individual product pages on a small business storefront in South Africa. Return JSON only: {"title":"...","metaDescription":"..."}. Title max 60 chars, description max 155 chars. No hype or false claims.',
          messages: [
            {
              role: 'user',
              content: `Business: ${config.name}. Product: ${product.name}. Price: ${product.price || 'n/a'}. Description: ${product.description?.slice(0, 300) || 'n/a'}. Fallback title: ${resolved.title}. Fallback description: ${defaultProductSeoDescription(config, { name: product.name, price: product.price })}.`,
            },
          ],
        });
        const parsed = JSON.parse(content) as { title?: string; metaDescription?: string };
        if (!parsed.title?.trim() || !parsed.metaDescription?.trim()) {
          throw new Error('AI returned empty SEO fields');
        }
        return NextResponse.json({
          title: parsed.title.trim().slice(0, 70),
          metaDescription: parsed.metaDescription.trim().slice(0, 160),
        });
      } catch (inner) {
        await refundAfterAiFailureOrRethrow(auth.companyId, auth, reservation, inner);
      }
    }
    if (!body.pageId || body.pageId === 'defaults') {
      return ownerRouteErrorResponse(new Error('pageId or productId missing in request body'), {
        status: 400,
        code: 'seo_suggest_bad_request',
        userMessage: 'pageId or productId required',
      });
    }
    const label = PAGE_LABELS[body.pageId] || body.pageId;
    const auth = ownerAiAuth(owner);
    const reservation = await reserveOwnerAiEdit(auth, 'owner_seo_suggest');
    try {
      const { content } = await chatCompletion({
        jsonMode: true,
        system:
          'You write concise SEO titles and meta descriptions for small business storefronts in South Africa. Return JSON only: {"title":"...","metaDescription":"..."}. Title max 60 chars, description max 155 chars. No hype or false claims.',
        messages: [
          {
            role: 'user',
            content: `Business: ${config.name}. Description: ${config.description || config.tagline || ''}. Page: ${label}. Fallback title: ${defaultTitleForPage(config, body.pageId)}. Fallback description: ${defaultDescriptionForPage(config, body.pageId)}.`,
          },
        ],
      });
      const parsed = JSON.parse(content) as { title?: string; metaDescription?: string };
      if (!parsed.title?.trim() || !parsed.metaDescription?.trim()) {
        throw new Error('AI returned empty SEO fields');
      }
      return NextResponse.json({
        title: parsed.title.trim().slice(0, 70),
        metaDescription: parsed.metaDescription.trim().slice(0, 160),
      });
    } catch (inner) {
      await refundAfterAiFailureOrRethrow(auth.companyId, auth, reservation, inner);
    }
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
      code: 'seo_suggest_failed',
      userMessage: 'AI suggest failed',
    });
  }
}