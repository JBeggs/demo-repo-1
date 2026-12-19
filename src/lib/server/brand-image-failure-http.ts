import type { AiImageErrorCode } from './ai-image-errors';

export function httpStatusForBrandImageFailure(
  code: AiImageErrorCode,
  allowanceExceeded = false
): number {
  if (allowanceExceeded || code === 'image_allowance_exceeded') return 429;
  if (code === 'image_api_key_missing') return 503;
  if (code === 'image_timeout') return 504;
  if (code === 'image_request_too_large') return 413;
  if (code === 'image_content_filtered') return 422;
  return 500;
}