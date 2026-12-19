import { NextResponse } from 'next/server';
import { loadSiteConfigFromDisk } from '@/lib/server/load-site-config';
import { proposeOwnerChanges } from '@/lib/server/owner-ai';
import { PublishAuthError } from '@/lib/server/publish-auth';
import { assertCanMutateSite } from '@/lib/server/onboarding-guard';
import { aiConfigured } from '@/lib/server/ai-client';
import { OwnerAssistantOutputError } from '@/lib/server/owner-assistant-output';
import { serverListProducts } from '@/lib/server/backend-server';
import { attachOnboardingResponseMeta } from '@/lib/server/onboarding-api-response';
import { ownerRouteErrorResponse } from '@/lib/server/owner-route-response';
import {
  aiAllowanceResponse,
  isAiAllowanceError,
  ownerAiAuth,
  refundAfterAiFailureOrRethrow,
  reserveOwnerAiEdit,
} from '@/lib/server/ai-usage-guard';
import { featureConsentAccepted } from '@/lib/commerce/feature-consent';
import { ownerEditorTabContext, parseOwnerEditorTab } from '@/lib/owner/owner-editor-tabs';
import { ownerTabHasCustomAi } from '@/lib/owner/owner-editor-ai-profile';

export async function POST(request: Request) {
  try {
    const { owner } = await assertCanMutateSite(request);
    if (!owner) {
      return NextResponse.json({ error: 'Owner authentication required' }, { status: 401 });
    }
    const config = await loadSiteConfigFromDisk();
    if (!config) {
      return NextResponse.json({ error: 'Site not configured' }, { status: 400 });
    }
    if (!featureConsentAccepted(config, 'ai_assisted_edits')) {
      return NextResponse.json(
        {
          error:
            'AI-assisted edits are off for this site. Turn them on under Settings → Feature choices.',
        },
        { status: 403 }
      );
    }
    const body = (await request.json()) as {
      message: string;
      language?: string;
      history?: { role: 'user' | 'assistant'; content: string }[];
      editorTab?: string;
    };
    const auth = ownerAiAuth(owner);
    const meterGemini = aiConfigured();
    const editorTab = body.editorTab === undefined ? undefined : parseOwnerEditorTab(body.editorTab);
    if (body.editorTab !== undefined && !editorTab) {
      return NextResponse.json({ error: `Unknown editor section: ${body.editorTab}` }, { status: 400 });
    }
    const tabNote = editorTab ? `${ownerEditorTabContext(editorTab)} ` : '';
    // Sections with their own AI profile do not edit products, so their list is not fetched.
    const products = ownerTabHasCustomAi(editorTab)
      ? []
      : await serverListProducts(owner.accessToken, owner.companyId);
    const result = await proposeOwnerChanges({
      products,
      editorTab,
      message: tabNote + body.message,
      language: body.language || config.preferredLanguage || 'en',
      config,
      history: body.history || [],
      onBeforeGemini: meterGemini
        ? async () => reserveOwnerAiEdit(auth, 'owner_assistant')
        : undefined,
      onGeminiFailed: meterGemini
        ? async (reservation, aiErr) =>
            refundAfterAiFailureOrRethrow(auth.companyId, auth, reservation, aiErr)
        : undefined,
    });
    const { metered: _m, needsInfoDetail, ...payload } = result;
    if (result.needsInfo) console.warn(`[owner-assistant] ${needsInfoDetail}`);
    return NextResponse.json(payload);
  } catch (err) {
    if (err instanceof OwnerAssistantOutputError) {
      console.error(`[owner-assistant] ${err.detail}`);
      return NextResponse.json(
        attachOnboardingResponseMeta(
          { error: err.message, code: 'assistant_invalid_output' },
          { httpStatus: 502, code: 'assistant_invalid_output' },
          new Error(err.detail)
        ),
        { status: 502 }
      );
    }
    if (isAiAllowanceError(err)) {
      return aiAllowanceResponse(err);
    }
    if (err instanceof PublishAuthError) {
      return ownerRouteErrorResponse(err, {
        status: err.status,
        code: 'owner_auth_failed',
        userMessage: err.message,
      });
    }
    // Surface missing-env-var errors clearly (no silent fallback).
    if (err instanceof Error && err.message === 'AI_API_KEY is not configured') {
      return ownerRouteErrorResponse(err, {
        status: 503,
        code: 'ai_api_key_missing',
        userMessage: 'AI_API_KEY is not configured',
      });
    }
    return ownerRouteErrorResponse(err, {
      status: 502,
      code: 'assistant_failed',
      userMessage: 'Assistant failed',
    });
  }
}