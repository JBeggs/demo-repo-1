import type { AiImageErrorCode } from '@/lib/server/ai-image-errors';
import {
  brandImagePublicErrorCode,
  type BrandImagePublicErrorCode,
} from './brand-image-public-error';

export type BrandImageErrorMeta = {
  httpStatus?: number;
  apiError?: string;
};

export function formatBrandImageErrorDetails(params: {
  code: AiImageErrorCode;
  publicCode?: BrandImagePublicErrorCode;
  httpStatus?: number;
  apiError?: string;
}): string {
  const publicCode = params.publicCode ?? brandImagePublicErrorCode(params.code);
  const parts: string[] = [];
  if (params.httpStatus !== undefined && params.httpStatus > 0) {
    parts.push(`HTTP ${params.httpStatus}`);
  }
  parts.push(publicCode);
  if (params.apiError?.trim()) {
    parts.push(params.apiError.trim().slice(0, 120));
  }
  return parts.join(' · ');
}

export function mapHttpStatusToImageErrorCode(status: number): AiImageErrorCode {
  if (status === 401 || status === 403) return 'image_api_key_missing';
  if (status === 413) return 'image_request_too_large';
  if (status === 408 || status === 504) return 'image_timeout';
  if (status === 429) return 'image_allowance_exceeded';
  return 'image_provider_error';
}