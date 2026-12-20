import { NextResponse } from 'next/server';
import { e2eTestRoutesAllowed } from '@/lib/server/e2e-test-routes';
import { writeSiteResetProgress } from '@/lib/server/site-reset-progress';
import { mockSiteResetTasksForTests } from '@/lib/server/site-reset-tasks';
import { SITE_RESET_STUCK_PUBLISHED_USER_MESSAGE } from '@/lib/server/site-reset-stuck-published';

export async function POST(request: Request) {
  if (!e2eTestRoutesAllowed()) {
    return NextResponse.json({ error: 'Not found' }, { status: 404 });
  }
  let companyId: string;
  let taskId: string | undefined;
  try {
    const body = (await request.json()) as { companyId?: string; taskId?: string };
    companyId = body.companyId || '';
    taskId = body.taskId;
  } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 });
  }
  if (!companyId) {
    return NextResponse.json({ error: 'companyId required' }, { status: 400 });
  }
  const row = taskId
    ? mockSiteResetTasksForTests().find((t) => t.id === taskId)
    : [...mockSiteResetTasksForTests()].reverse().find((t) => t.companyId === companyId);
  if (!row) {
    return NextResponse.json({ error: 'No site reset task for company' }, { status: 404 });
  }
  await writeSiteResetProgress(companyId, {
    taskId: row.id,
    step: 'failed',
    removeProducts: Boolean(row.metadata.remove_products),
    error: SITE_RESET_STUCK_PUBLISHED_USER_MESSAGE,
    executedSteps: ['claiming'],
    updatedAt: Date.now(),
  });
  return NextResponse.json({ ok: true, taskId: row.id });
}