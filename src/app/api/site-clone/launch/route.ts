/**
 * POST /api/site-clone/launch
 *
 * Hands the confirmed site-clone blueprint + owner notes to a Cursor Cloud
 * Agent (autoCreatePR: true) and returns the agent ID, URL, and initial status.
 *
 * Rules:
 * - Zero retries or fallbacks.
 * - Returns 503 immediately with the missing env var name when CURSOR_API_KEY
 *   or CURSOR_BRAND_REPO_URL is absent.
 * - Owner authentication is required.
 */

import { NextResponse } from 'next/server';
import { PublishAuthError } from '@/lib/server/publish-auth';
import { resolveSiteCloneLaunchOwner } from '@/lib/server/site-clone-launch-owner';
import { ownerRouteErrorResponse } from '@/lib/server/owner-route-response';
import { launchCursorBuild } from '@/lib/server/cursor-build-launch';
import { showDebugErrorsEnabled } from '@/lib/server/show-debug-errors';
import type { SiteBlueprint } from '@/lib/server/site-clone-analyzer';
import { buildClonePrompt } from '@/lib/server/site-clone-launch-prompt';
import { readRawSiteConfigJson } from '@/lib/server/load-site-config';
import { resolveIncludeSourceContentInClonePrompt } from '@/lib/server/site-clone-site-content';

export const maxDuration = 60;

export async function POST(request: Request) {
  try {
    const owner = await resolveSiteCloneLaunchOwner(request);
    if (!owner) {
      return NextResponse.json({ error: 'Owner authentication required' }, { status: 401 });
    }

    const body = (await request.json().catch(() => ({}))) as {
      blueprint?: SiteBlueprint;
      ownerNotes?: string;
      startingRef?: string;
    };

    if (!body.blueprint || !body.blueprint.url) {
      return NextResponse.json(
        { error: 'blueprint with url is required' },
        { status: 400 }
      );
    }

    const companySlug = owner.company.slug?.trim();
    if (!companySlug) {
      return NextResponse.json(
        { error: 'Verified owner company is missing a slug.' },
        { status: 502 }
      );
    }

    const ownerNotes = body.ownerNotes?.trim() ?? '';
    const siteConfigOnDisk = await readRawSiteConfigJson();
    const includeSourceContent = resolveIncludeSourceContentInClonePrompt({
      siteConfig: siteConfigOnDisk,
      ownerNotes,
    });

    const prompt = buildClonePrompt(body.blueprint, ownerNotes, owner.companyId, companySlug, {
      includeSourceContent,
    });

    const result = await launchCursorBuild({
      prompt,
      startingRef: body.startingRef,
    });

    return NextResponse.json({
      agentId: result.agentId,
      agentUrl: result.agentUrl ?? '',
      runId: result.runId ?? '',
      status: result.status ?? 'queued',
      prUrl: result.prUrl ?? '',
      modelUsed: result.modelUsed,
      includeSourceContent,
    });
  } catch (err) {
    if (err instanceof PublishAuthError) {
      return ownerRouteErrorResponse(err, {
        status: err.status,
        code: 'owner_auth_failed',
        userMessage: err.message,
      });
    }

    const isMissingEnv =
      err instanceof Error &&
      (err.message === 'CURSOR_API_KEY is not configured' ||
        err.message === 'CURSOR_BRAND_REPO_URL is not configured');
    if (isMissingEnv) {
      return NextResponse.json(
        {
          error: (err as Error).message,
          code: 'cursor_env_missing',
          showDebugErrors: showDebugErrorsEnabled(),
        },
        { status: 503 }
      );
    }

    return ownerRouteErrorResponse(err, {
      status: 502,
      code: 'site_clone_launch_failed',
      userMessage: 'Site clone launch failed',
    });
  }
}