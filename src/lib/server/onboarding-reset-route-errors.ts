import { NextResponse } from 'next/server';
import { attachOnboardingResponseMeta } from './onboarding-api-response';
import { siteResetUserFacingError } from './site-reset-errors';

export function siteResetLookupErrorResponse(lookup: {
  status: number;
  error: string;
  cause?: unknown;
}) {
  const userMessage = siteResetUserFacingError(lookup.status, lookup.error);
  const code = lookup.status === 403 ? 'site_reset_owner_only' : 'site_reset_backend_failed';
  return NextResponse.json(
    attachOnboardingResponseMeta(
      { error: userMessage, code },
      { httpStatus: lookup.status, code },
      lookup.cause ?? new Error(lookup.error)
    ),
    { status: lookup.status }
  );
}
