import type { OnboardingClientDebugError } from '@/lib/onboarding/onboarding-debug-types';
import { buildOnboardingClientDebugError } from './onboarding-api-response';

export type BrandImageFailureStep =
  | 'start'
  | 'start_cursor_create'
  | 'status_poll'
  | 'status_handler'
  | 'cursor_poll'
  | 'cursor_artifact_list'
  | 'cursor_artifact_download'
  | 'pack_candidates'
  | 'client_start_fetch'
  | 'client_status_fetch'
  | 'client_timeout'
  | 'client_parse';

export function logBrandImageFailure(
  step: BrandImageFailureStep,
  details: Record<string, unknown>
): void {
  console.error('[brand-image]', { step, ...details });
}

export function brandImageClientDebug(params: {
  step: BrandImageFailureStep;
  code: string;
  message?: string;
  httpStatus?: number;
}): OnboardingClientDebugError | undefined {
  return buildOnboardingClientDebugError({
    step: params.step,
    httpStatus: params.httpStatus,
    code: params.code,
    message: params.message,
  });
}