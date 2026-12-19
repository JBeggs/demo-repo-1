/**
 * GET /api/site-clone/status?agentId=...
 *
 * Public status poll for a site-clone Cursor Cloud Agent build.
 * Returns current status and PR URL without requiring owner authentication,
 * so the onboarding flow (before the owner is fully authenticated) can poll.
 */

import { NextResponse } from 'next/server';
import { pollCursorBuildStatus } from '@/lib/server/cursor-build-launch';

export async function GET(request: Request) {
  const url = new URL(request.url);
  const agentId = url.searchParams.get('agentId')?.trim();
  if (!agentId) {
    return NextResponse.json({ error: 'agentId is required' }, { status: 400 });
  }

  try {
    const record = await pollCursorBuildStatus(agentId);
    return NextResponse.json(record);
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Status poll failed';
    return NextResponse.json({ error: msg }, { status: 502 });
  }
}
