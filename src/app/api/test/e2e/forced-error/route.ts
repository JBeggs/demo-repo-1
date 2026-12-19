import { NextResponse } from 'next/server';
import { attachOnboardingResponseMeta } from '@/lib/server/onboarding-api-response';
import { e2eTestRoutesAllowed } from '@/lib/server/e2e-test-routes';

export async function GET() {
  if (!e2eTestRoutesAllowed()) {
    return NextResponse.json({ error: 'Not found' }, { status: 404 });
  }
  const err = new Error('boom');
  return NextResponse.json(
    attachOnboardingResponseMeta(
      { ok: false, error: 'Could not clear onboarding draft.' },
      { httpStatus: 503, code: 'e2e_forced_failure' },
      err
    ),
    { status: 503 }
  );
}