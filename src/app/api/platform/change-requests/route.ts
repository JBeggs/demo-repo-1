import { NextResponse } from 'next/server';
import {
  assertPlatformChangeRequestAccess,
  cursorApiConfigured,
  PlatformRouteNotFound,
} from '@/lib/server/platform-admin-auth';
import { platformChangeRequestsFeatureEnabled } from '@/lib/server/platform-admin-emails';
import { rateLimitPlatformAdmin } from '@/lib/server/platform-rate-limit';
import {
  createPlatformChangeRequest,
  listPlatformChangeRequests,
  updatePlatformChangeRequest,
  type PlatformChangeRequest,
} from '@/lib/server/platform-change-request-store';
import {
  createCursorCloudAgent,
  fetchCursorAgentStatus,
} from '@/lib/server/cursor-cloud-agents';
import { apiRouteErrorResponse } from '@/lib/server/api-route-error-response';
import {
  PLATFORM_CHANGE_REQUESTS_DISABLED_MESSAGE,
  platformChangeRequestsServerEnabled,
} from '@/lib/server/platform-change-request-server';

export const maxDuration = 60;

function notFoundResponse() {
  return new NextResponse(null, { status: 404 });
}

async function refreshStatuses(rows: PlatformChangeRequest[]): Promise<PlatformChangeRequest[]> {
  if (!cursorApiConfigured()) return rows;
  const out: PlatformChangeRequest[] = [];
  for (const row of rows) {
    if (!row.agentId || row.status === 'failed' || row.status === 'completed') {
      out.push(row);
      continue;
    }
    const live = await fetchCursorAgentStatus(row.agentId);
    if (live.status || live.prUrl) {
      const updated = await updatePlatformChangeRequest(row.id, {
        status: live.status || row.status,
        prUrl: live.prUrl || row.prUrl,
      });
      out.push(updated || row);
    } else {
      out.push(row);
    }
  }
  return out;
}

export async function GET(request: Request) {
  try {
    await assertPlatformChangeRequestAccess(request);
  } catch (err) {
    if (err instanceof PlatformRouteNotFound) return notFoundResponse();
    return notFoundResponse();
  }

  if (!platformChangeRequestsServerEnabled()) {
    return NextResponse.json(
      { error: PLATFORM_CHANGE_REQUESTS_DISABLED_MESSAGE, serverlessDisabled: true },
      { status: 503 }
    );
  }

  try {
    const rows = await listPlatformChangeRequests();
    const refreshed = await refreshStatuses(rows);
    return NextResponse.json({
      enabled: platformChangeRequestsFeatureEnabled(),
      cursorApiConfigured: cursorApiConfigured(),
      requests: refreshed,
    });
  } catch (err) {
    return apiRouteErrorResponse(err, {
      status: 500,
      code: 'platform_change_requests_list_failed',
      userMessage: 'Failed to list requests',
    });
  }
}

export async function POST(request: Request) {
  let session;
  try {
    session = await assertPlatformChangeRequestAccess(request);
    rateLimitPlatformAdmin(request, 10, session.email);
  } catch (err) {
    if (err instanceof PlatformRouteNotFound) return notFoundResponse();
    if (err instanceof Error && err.message.includes('Rate limit')) {
      return apiRouteErrorResponse(err, {
        status: 429,
        code: 'platform_rate_limited',
        userMessage: err.message,
      });
    }
    return notFoundResponse();
  }

  if (!platformChangeRequestsServerEnabled()) {
    return NextResponse.json(
      { error: PLATFORM_CHANGE_REQUESTS_DISABLED_MESSAGE, serverlessDisabled: true },
      { status: 503 }
    );
  }

  if (!cursorApiConfigured()) {
    return NextResponse.json(
      { error: 'CURSOR_API_KEY is not configured on this deployment.' },
      { status: 503 }
    );
  }

  try {
    const body = (await request.json()) as {
      prompt?: string;
      repo?: PlatformChangeRequest['repo'];
    };
    const prompt = body.prompt?.trim();
    if (!prompt || prompt.length < 12) {
      return NextResponse.json({ error: 'Describe the change (at least 12 characters).' }, { status: 400 });
    }
    if (prompt.length > 8000) {
      return NextResponse.json({ error: 'Prompt is too long.' }, { status: 400 });
    }
    const repo = body.repo === 'site-builder-new' ? 'site-builder-new' : 'site-builder-testing';

    const row = await createPlatformChangeRequest({ prompt, repo });
    try {
      const launched = await createCursorCloudAgent({
        prompt,
        repoUrl: row.repoUrl,
        startingRef: 'main',
        autoCreatePR: true,
      });
      const updated = await updatePlatformChangeRequest(row.id, {
        status: launched.status || 'running',
        agentId: launched.agentId,
        agentUrl: launched.agentUrl,
        prUrl: launched.prUrl,
        modelUsed: launched.modelUsed,
      });
      return NextResponse.json({ request: updated });
    } catch (launchErr) {
      const message = launchErr instanceof Error ? launchErr.message : 'Launch failed';
      await updatePlatformChangeRequest(row.id, { status: 'failed', error: message });
      return apiRouteErrorResponse(launchErr, {
        status: 502,
        code: 'platform_agent_launch_failed',
        userMessage: message,
      });
    }
  } catch (err) {
    return apiRouteErrorResponse(err, {
      status: 500,
      code: 'platform_change_request_create_failed',
      userMessage: 'Failed to create request',
    });
  }
}