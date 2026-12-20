import { NextResponse } from 'next/server';
import { attachOnboardingResponseMeta } from './onboarding-api-response';
import { BackendApiError } from './backend-api-error';
import { onboardingProgressFailureMessage } from './onboarding-progress-route';
import { PublishAuthError } from './publish-auth';
import { ownerRouteFailureMessage, ownerRouteFailureStatus } from './owner-route-response';

export function apiRouteErrorResponse(
  err: unknown,
  options: {
    status: number;
    code: string;
    userMessage: string;
    extra?: Record<string, unknown>;
  }
) {
  const status = ownerRouteFailureStatus(err, options.status);
  const error = ownerRouteFailureMessage(err, options.userMessage);
  return NextResponse.json(
    attachOnboardingResponseMeta(
      { error, code: options.code, ...options.extra },
      { httpStatus: status, code: options.code },
      err
    ),
    { status }
  );
}

export function storeApiErrorResponse(
  err: unknown,
  fallback: { status: number; code: string; message: string }
) {
  if (err instanceof BackendApiError) {
    return apiRouteErrorResponse(err, {
      status: err.status,
      code: err.code,
      userMessage: err.userMessage,
    });
  }
  if (err instanceof PublishAuthError) {
    return apiRouteErrorResponse(err, {
      status: err.status,
      code: 'auth_failed',
      userMessage: err.message,
    });
  }
  const message = err instanceof Error ? err.message : fallback.message;
  return apiRouteErrorResponse(err, {
    status: fallback.status,
    code: fallback.code,
    userMessage: message,
  });
}