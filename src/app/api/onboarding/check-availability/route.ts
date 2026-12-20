import { NextResponse } from 'next/server';
import {
  checkOnboardingRegistrationAvailability,
  type RegistrationAvailabilityKind,
} from '@/lib/server/onboarding-registration-check';
import { attachOnboardingResponseMeta } from '@/lib/server/onboarding-api-response';

export async function POST(request: Request) {
  let body: { kind?: RegistrationAvailabilityKind; value?: string };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return NextResponse.json(
      attachOnboardingResponseMeta(
        { ok: false, code: 'invalid_body' },
        { httpStatus: 400, code: 'invalid_body' },
        new Error('invalid_body')
      ),
      { status: 400 }
    );
  }

  const kind = body.kind;
  const value = typeof body.value === 'string' ? body.value.trim() : '';
  if (kind !== 'email' && kind !== 'phone') {
    return NextResponse.json({ ok: false, code: 'invalid_kind' }, { status: 400 });
  }
  if (!value) {
    return NextResponse.json({ ok: false, code: 'invalid_format' }, { status: 400 });
  }

  try {
    const result = await checkOnboardingRegistrationAvailability(request, kind, value);
    return NextResponse.json(
      attachOnboardingResponseMeta({
        ok: true,
        available: result.available,
        lookupSupported: result.lookupSupported,
      })
    );
  } catch (err) {
    const code = err instanceof Error && 'code' in err ? String((err as { code?: string }).code) : '';
    if (code === 'rate_limited') {
      return NextResponse.json(
        attachOnboardingResponseMeta(
          { ok: false, code: 'rate_limited' },
          { httpStatus: 429, code: 'rate_limited' },
          err
        ),
        { status: 429 }
      );
    }
    if (code === 'invalid_format') {
      return NextResponse.json({ ok: false, code: 'invalid_format' }, { status: 400 });
    }
    console.error('[onboarding/check-availability]', kind, err instanceof Error ? err.message : err);
    return NextResponse.json(
      attachOnboardingResponseMeta(
        { ok: false, code: 'unavailable' },
        { httpStatus: 503, code: 'unavailable' },
        err
      ),
      { status: 503 }
    );
  }
}