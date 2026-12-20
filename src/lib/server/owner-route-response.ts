import { NextResponse } from 'next/server';
import { attachOnboardingResponseMeta } from './onboarding-api-response';
import { onboardingProgressFailureMessage } from './onboarding-progress-route';
import { httpStatusFromBackendErrorMessage } from './backend-http';
import { PublishAuthError } from './publish-auth';
import { BackendApiError } from './backend-api-error';
import { backendHttpErrorMessage } from './backend-http';
import { nonEmptyErrorMessage } from './ai-client';

export function ownerRouteFailureStatus(err: unknown, fallback: number): number {
  if (err instanceof PublishAuthError) return err.status;
  if (err instanceof BackendApiError && err.upstream) return err.upstream.httpStatus;
  if (err instanceof BackendApiError) return err.status;
  if (err instanceof Error && err.message.startsWith('Backend returned ')) {
    return httpStatusFromBackendErrorMessage(err.message);
  }
  if (err instanceof Error && err.message.includes('AI provider returned ')) {
    const match = /AI provider returned (\d{3}) /.exec(err.message);
    if (match) return Number(match[1]);
  }
  return fallback;
}

export function ownerRouteFailureMessage(err: unknown, fallback: string): string {
  if (err instanceof BackendApiError && err.upstream) {
    return backendHttpErrorMessage(err.upstream.httpStatus, err.upstream.path);
  }
  if (err instanceof BackendApiError && err.userMessage.trim()) {
    return err.userMessage.trim();
  }
  if (err instanceof Error && err.message.includes('AI provider returned ')) {
    return err.message.trim();
  }
  return onboardingProgressFailureMessage(err, fallback);
}

/** JSON error for owner/onboarding-adjacent routes; debug carries the real thrown error when enabled. */
export function ownerRouteErrorResponse(
  err: unknown,
  options: {
    status: number;
    code: string;
    userMessage: string;
    extra?: Record<string, unknown>;
  }
) {
  const status = ownerRouteFailureStatus(err, options.status);
  const error = nonEmptyErrorMessage(err, ownerRouteFailureMessage(err, options.userMessage));
  return NextResponse.json(
    attachOnboardingResponseMeta(
      { error, code: options.code, ...options.extra },
      { httpStatus: status, code: options.code },
      err
    ),
    { status }
  );
}