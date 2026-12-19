import type { AiImageErrorCode } from './ai-image-errors';
import {
  brandImagePublicErrorCode,
  type BrandImagePublicErrorCode,
} from '@/lib/onboarding/brand-image-public-error';

export type { BrandImagePublicErrorCode };
export { brandImagePublicErrorCode };

export function brandImageErrorLogFields(internal: AiImageErrorCode): {
  code: AiImageErrorCode;
  publicCode: BrandImagePublicErrorCode;
} {
  return { code: internal, publicCode: brandImagePublicErrorCode(internal) };
}