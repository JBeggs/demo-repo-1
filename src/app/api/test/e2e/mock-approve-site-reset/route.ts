import { NextResponse } from 'next/server';
import { e2eTestRoutesAllowed } from '@/lib/server/e2e-test-routes';
import { mockApproveSiteReset } from '@/lib/server/site-reset-tasks';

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
  const row = mockApproveSiteReset(companyId);
  if (!row) {
    return NextResponse.json({ error: 'No pending site reset task' }, { status: 404 });
  }
  return NextResponse.json({ ok: true, taskId: row.id });
}