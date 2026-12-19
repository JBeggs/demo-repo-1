/**
 * POST /api/owner/cursor-build
 *
 * Launches a Cursor Cloud Agent build from a Gemini-approved change brief.
 * This is the **execution** side of the Gemini=chat / Cursor=execution split:
 * Gemini proposes via /api/owner/assistant (chat only), and the owner clicks
 * "Launch build" to execute here.
 *
 * Rules:
 * - Zero retries or fallbacks.
 * - Returns 503 immediately if CURSOR_API_KEY or CURSOR_BRAND_REPO_URL is absent
 *   and names the missing variable in the error message.
 * - Returns agentId, agentUrl, runId, status, and prUrl (empty string when
 *   the PR is not yet created).
 */

import { NextResponse } from 'next/server';
import { assertCanMutateSite } from '@/lib/server/onboarding-guard';
import { PublishAuthError } from '@/lib/server/publish-auth';
import { ownerRouteErrorResponse } from '@/lib/server/owner-route-response';
import { launchCursorBuild } from '@/lib/server/cursor-build-launch';
import { showDebugErrorsEnabled } from '@/lib/server/show-debug-errors';

export const maxDuration = 60;

export async function POST(request: Request) {
  try {
    const { owner } = await assertCanMutateSite(request);
    if (!owner) {
      return NextResponse.json({ error: 'Owner authentication required' }, { status: 401 });
    }

    const body = (await request.json()) as {
      prompt?: string;
      startingRef?: string;
    };
    if (!body.prompt?.trim()) {
      return NextResponse.json({ error: 'prompt is required' }, { status: 400 });
    }

    const result = await launchCursorBuild({
      prompt: body.prompt.trim(),
      startingRef: body.startingRef,
    });

    return NextResponse.json({
      agentId: result.agentId,
      agentUrl: result.agentUrl ?? '',
      runId: result.runId ?? '',
      status: result.status ?? 'queued',
      prUrl: result.prUrl ?? '',
      modelUsed: result.modelUsed,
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
      code: 'cursor_build_failed',
      userMessage: 'Cursor build launch failed',
    });
  }
}

/** GET /api/owner/cursor-build?agentId=... — polls live agent status and PR URL. */
export async function GET(request: Request) {
  try {
    const { owner } = await assertCanMutateSite(request);
    if (!owner) {
      return NextResponse.json({ error: 'Owner authentication required' }, { status: 401 });
    }

    const url = new URL(request.url);
    const agentId = url.searchParams.get('agentId')?.trim();
    if (!agentId) {
      return NextResponse.json({ error: 'agentId is required' }, { status: 400 });
    }

    const { pollCursorBuildStatus } = await import('@/lib/server/cursor-build-launch');
    const record = await pollCursorBuildStatus(agentId);
    return NextResponse.json(record);
  } catch (err) {
    if (err instanceof PublishAuthError) {
      return ownerRouteErrorResponse(err, {
        status: err.status,
        code: 'owner_auth_failed',
        userMessage: err.message,
      });
    }
    return ownerRouteErrorResponse(err, {
      status: 502,
      code: 'cursor_status_failed',
      userMessage: 'Status poll failed',
    });
  }
}
