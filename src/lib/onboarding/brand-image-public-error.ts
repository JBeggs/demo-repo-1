import type { AiImageErrorCode } from '@/lib/server/ai-image-errors';

/** Stable codes for support / Vercel logs (shown in onboarding UI). */
export type BrandImagePublicErrorCode =
  | 'missing_config'
  | 'timeout'
  | 'request_too_large'
  | 'provider_error'
  | 'run_failed'
  | 'allowance_exceeded'
  | 'content_filtered'
  | 'model_unavailable';

export function brandImagePublicErrorCode(
  internal: AiImageErrorCode
): BrandImagePublicErrorCode {
  switch (internal) {
    case 'image_api_key_missing':
      return 'missing_config';
    case 'image_timeout':
      return 'timeout';
    case 'image_request_too_large':
      return 'request_too_large';
    case 'image_allowance_exceeded':
      return 'allowance_exceeded';
    case 'image_content_filtered':
      return 'content_filtered';
    case 'image_model_unavailable':
      return 'model_unavailable';
    case 'image_run_failed':
      return 'run_failed';
    case 'image_provider_error':
    default:
      return 'provider_error';
  }
}