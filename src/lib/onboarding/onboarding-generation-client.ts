import type { OnboardingApiMeta, OnboardingClientDebugError } from './onboarding-debug-types';
import { debugErrorFromApi, formatOnboardingDebugErrorLine } from './onboarding-debug-client';

export function logOnboardingGenerationFailure(
  channel: 'chat' | 'answer_review' | 'launch' | 'brand_image' | 'progress',
  details: Record<string, unknown>
): void {
  console.error(`[onboarding/${channel}]`, details);
}

export function onboardingFailureDebug(
  showDebug: boolean,
  data: OnboardingApiMeta & {
    error?: string;
    code?: string;
    httpStatus?: number;
    debugError?: OnboardingClientDebugError;
  },
  res?: Response
): OnboardingClientDebugError | null {
  const enabled = Boolean(data.showDebugErrors) || showDebug;
  if (!enabled) return null;
  if (data.debugError) return data.debugError;
  return (
    debugErrorFromApi(true, {
      ...data,
      httpStatus: data.httpStatus ?? res?.status,
    }) ?? null
  );
}

export function onboardingFailureChatLine(
  showDebug: boolean,
  friendly: string,
  debug: OnboardingClientDebugError | null
): string {
  if (showDebug && debug) {
    const line = formatOnboardingDebugErrorLine(debug);
    if (line) return line;
    if (debug.message) return debug.message;
  }
  return friendly;
}