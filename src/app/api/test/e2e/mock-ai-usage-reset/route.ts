import { NextResponse } from 'next/server';
import { e2eTestRoutesAllowed } from '@/lib/server/e2e-test-routes';
import { mockBackend } from '@/lib/server/mock-backend';

/** E2E only: clears mock AI usage so specs that call the (mock) assistant do not exhaust the monthly allowance. */
export async function POST() {
  if (!e2eTestRoutesAllowed()) {
    return NextResponse.json({ error: 'Not found' }, { status: 404 });
  }
  mockBackend.aiUsageReplace({});
  return NextResponse.json({ ok: true });
}
