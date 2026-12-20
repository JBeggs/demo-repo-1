import type { OnboardingClientDebugError } from '@/lib/onboarding/onboarding-debug-types';
import type { OnboardingLaunchDiagnosticsFlags } from '@/lib/onboarding/onboarding-launch-diagnostics';
import { debugInputFromThrown } from './http-debug-from-thrown';
import { sanitizeOnboardingDebugMessage } from './sanitize-onboarding-debug-message';
import { showDebugErrorsEnabled } from './show-debug-errors';

export { debugInputFromThrown } from './http-debug-from-thrown';

export type OnboardingDebugInput = {
  httpStatus?: number;
  code: string;
  message?: string;
  step?: string;
  upstreamMethod?: string;
  upstreamPath?: string;
  upstreamHttpStatus?: number;
  upstreamBody?: string;
  launchDiagnostics?: OnboardingLaunchDiagnosticsFlags;
};

export function buildOnboardingClientDebugError(
  input: OnboardingDebugInput
): OnboardingClientDebugError | undefined {
  if (!showDebugErrorsEnabled()) return undefined;
  return {
    httpStatus: input.httpStatus,
    code: input.code,
    step: input.step,
    message: sanitizeOnboardingDebugMessage(input.message, 800),
    upstreamMethod: input.upstreamMethod,
    upstreamPath: input.upstreamPath,
    upstreamHttpStatus: input.upstreamHttpStatus,
    upstreamBody: input.upstreamBody,
    launchDiagnostics: input.launchDiagnostics,
  };
}

/** Attach `showDebugErrors` and optional sanitized `debugError` for onboarding API JSON. */
export function attachOnboardingResponseMeta<T extends Record<string, unknown>>(
  body: T,
  debug?: OnboardingDebugInput,
  cause?: unknown
): T & { showDebugErrors: boolean; debugError?: OnboardingClientDebugError } {
  const enabled = showDebugErrorsEnabled();
  const resolvedDebug =
    debug && cause !== undefined
      ? debugInputFromThrown(cause, debug)
      : debug
        ? { ...debug, message: undefined }
        : undefined;
  const debugError = resolvedDebug ? buildOnboardingClientDebugError(resolvedDebug) : undefined;
  return {
    ...body,
    showDebugErrors: enabled,
    ...(debugError ? { debugError } : {}),
  };
}

export function onboardingClientMetaOnly(): { showDebugErrors: boolean } {
  return { showDebugErrors: showDebugErrorsEnabled() };
}