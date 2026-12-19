import { NextResponse } from 'next/server';
import { rm } from 'fs/promises';
import { e2eTestRoutesAllowed } from '@/lib/server/e2e-test-routes';
import { serverWritableRoot } from '@/lib/server/server-writable-path';

/** Clears ephemeral SERVER_WRITABLE_ROOT between e2e steps (mock + VERCEL simulation). */
export async function POST() {
  if (!e2eTestRoutesAllowed()) {
    return NextResponse.json({ error: 'Not found' }, { status: 404 });
  }
  const root = serverWritableRoot();
  await rm(root, { recursive: true, force: true });
  return NextResponse.json({ ok: true, wiped: root });
}