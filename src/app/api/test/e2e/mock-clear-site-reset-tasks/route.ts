import { NextResponse } from 'next/server';
import { e2eTestRoutesAllowed } from '@/lib/server/e2e-test-routes';
import { mockSiteResetTasksForTests } from '@/lib/server/site-reset-tasks';

export async function POST() {
  if (!e2eTestRoutesAllowed()) {
    return NextResponse.json({ error: 'Not found' }, { status: 404 });
  }
  mockSiteResetTasksForTests().length = 0;
  return NextResponse.json({ ok: true });
}