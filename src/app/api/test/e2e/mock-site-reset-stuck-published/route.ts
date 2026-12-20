import { NextResponse } from 'next/server';
import { e2eTestRoutesAllowed } from '@/lib/server/e2e-test-routes';
import { clearSiteResetProgress } from '@/lib/server/site-reset-progress';
import { mockStuckSiteResetPublished } from '@/lib/server/site-reset-tasks';

export async function POST(request: Request) {
  if (!e2eTestRoutesAllowed()) {
    return NextResponse.json({ error: 'Not found' }, { status: 404 });
  }
  let companyId: string;
  try {
    const body = (await request.json()) as { companyId?: string };
    companyId = body.companyId || '';
  } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 });
  }
  if (!companyId) {
    return NextResponse.json({ error: 'companyId required' }, { status: 400 });
  }
  const task = mockStuckSiteResetPublished(companyId);
  if (!task) {
    return NextResponse.json({ error: 'No site reset task for company' }, { status: 404 });
  }
  await clearSiteResetProgress(companyId);
  return NextResponse.json({ ok: true, taskId: task.id });
}