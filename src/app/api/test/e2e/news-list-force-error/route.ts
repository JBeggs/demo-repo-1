import { NextResponse } from 'next/server';
import {
  E2E_NEWS_LIST_FORCE_COOKIE,
  e2eNewsListHelpersEnabled,
  getE2eForceNewsListHttpStatus,
} from '@/lib/server/news-backend';

function helpersDisabled() {
  return !e2eNewsListHelpersEnabled();
}

function applyForceCookie(res: NextResponse, status: number | null) {
  if (status === null) {
    res.cookies.delete(E2E_NEWS_LIST_FORCE_COOKIE);
  } else {
    res.cookies.set(E2E_NEWS_LIST_FORCE_COOKIE, String(status), {
      path: '/',
      httpOnly: true,
      sameSite: 'lax',
    });
  }
  return res;
}

export async function GET() {
  if (helpersDisabled()) {
    return NextResponse.json({ error: 'E2E helpers disabled' }, { status: 404 });
  }
  const status = await getE2eForceNewsListHttpStatus();
  return NextResponse.json({ status });
}

export async function POST(request: Request) {
  if (helpersDisabled()) {
    return NextResponse.json({ error: 'E2E helpers disabled' }, { status: 404 });
  }
  const body = (await request.json()) as { status?: number | null };
  const status =
    typeof body.status === 'number' && body.status >= 400 ? body.status : null;
  return applyForceCookie(NextResponse.json({ ok: true, status }), status);
}

export async function DELETE() {
  if (helpersDisabled()) {
    return NextResponse.json({ error: 'E2E helpers disabled' }, { status: 404 });
  }
  return applyForceCookie(NextResponse.json({ ok: true }), null);
}