import { BackendApiError } from './backend-api-error';
import type { OnboardingDebugInput } from './onboarding-api-response';
import { httpStatusFromBackendErrorMessage } from './backend-http';
import { sanitizeOnboardingDebugMessage } from './sanitize-onboarding-debug-message';
import { aiRefundFailureAppend } from './ai-usage-refund-failure';

function stackPreview(err: Error, maxFrames = 3): string {
  if (!err.stack) return '';
  return err.stack
    .split('\n')
    .slice(1, 1 + maxFrames)
    .map((line) => line.trim())
    .filter(Boolean)
    .join(' → ');
}

function upstreamBodySnippet(body: unknown): string | undefined {
  if (body === undefined || body === null) return undefined;
  try {
    const raw = typeof body === 'string' ? body : JSON.stringify(body);
    if (!raw) return undefined;
    return raw.length > 500 ? `${raw.slice(0, 500)}…` : raw;
  } catch {
    return String(body).slice(0, 500);
  }
}

/** Build technical debug metadata from a caught error (not the friendly user message). */
export function debugInputFromThrown(
  err: unknown,
  base: OnboardingDebugInput
): OnboardingDebugInput {
  const parts: string[] = [];
  if (err instanceof Error && err.message.trim()) {
    parts.push(err.message.trim());
  } else if (err !== undefined && err !== null) {
    parts.push(String(err).slice(0, 400));
  }
  if (err instanceof Error) {
    const frames = stackPreview(err);
    if (frames) parts.push(frames);
  }
  const refundAppend = aiRefundFailureAppend(err);
  if (refundAppend) parts.push(refundAppend);

  let upstreamMethod = base.upstreamMethod;
  let upstreamPath = base.upstreamPath;
  let upstreamHttpStatus = base.upstreamHttpStatus ?? base.httpStatus;
  let upstreamBody = base.upstreamBody;

  if (err instanceof BackendApiError && err.upstream) {
    upstreamMethod = err.upstream.method;
    upstreamPath = err.upstream.path;
    upstreamHttpStatus = err.upstream.httpStatus;
    upstreamBody = upstreamBodySnippet(err.upstream.responseBody);
  } else if (err instanceof Error && err.message.startsWith('Backend returned ')) {
    upstreamHttpStatus = httpStatusFromBackendErrorMessage(err.message);
    const pathMatch = /for ([^\s:]+)/.exec(err.message);
    if (pathMatch?.[1]) upstreamPath = pathMatch[1];
  }

  const rawMessage = parts.join(' — ') || base.code || 'unknown_error';
  return {
    ...base,
    httpStatus: base.httpStatus ?? upstreamHttpStatus,
    message: sanitizeOnboardingDebugMessage(rawMessage, 800),
    upstreamMethod,
    upstreamPath,
    upstreamHttpStatus,
    upstreamBody: upstreamBody ? sanitizeOnboardingDebugMessage(upstreamBody, 720) : upstreamBody,
  };
}