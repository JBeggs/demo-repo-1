import type { OnboardingState } from '@/lib/onboarding/types';
import { AiImageGenerationError, type AiImageErrorCode } from './ai-image-errors';
import {
  brandImagePublicErrorCode,
  type BrandImagePublicErrorCode,
} from './brand-image-public-error';
import {
  attachOnboardingResponseMeta,
  buildOnboardingClientDebugError,
} from './onboarding-api-response';
import { logBrandImageFailure, type BrandImageFailureStep } from './brand-image-debug';
import { httpStatusForBrandImageFailure } from './brand-image-failure-http';
import { imageGenerationPricingNote } from '@/lib/onboarding/onboarding-pricing';
import { cursorBrandImageAvailable } from './onboarding-brand-image-cursor';
import { mockApiEnabled } from './mock-backend';

function stateAfterBrandImageFailure(
  state: OnboardingState,
  kind: 'logo' | 'banner',
  errorCode: AiImageErrorCode,
  clientDebug: ReturnType<typeof buildOnboardingClientDebugError>
): OnboardingState {
  const brandingStep =
    kind === 'banner'
      ? state.brandingStep?.startsWith('banner')
        ? state.brandingStep
        : 'banner_pick'
      : state.brandingStep && !state.brandingStep.startsWith('banner')
        ? state.brandingStep
        : 'logo_pick';
  return {
    ...state,
    phase: 'logo',
    brandingStep,
    brandImageCursorJob: undefined,
    pendingImageGeneration: undefined,
    brandImageGenerationStartedAt: undefined,
    imageGenerationError: {
      kind,
      code: errorCode,
      ...(clientDebug ? { debug: clientDebug } : {}),
    },
  };
}

export type ImageGenerationFailureOptions = {
  allowanceExceeded?: boolean;
  debugMessage?: string;
  step?: BrandImageFailureStep;
  httpStatus?: number;
  classified?: Pick<
    AiImageGenerationError,
    'providerStatus' | 'providerCode' | 'providerMessage' | 'message'
  >;
};

export function imageGenerationFailurePayload(
  kind: 'logo' | 'banner',
  state: OnboardingState,
  errorCode: AiImageErrorCode,
  options: ImageGenerationFailureOptions = {}
) {
  const allowanceExceeded = options.allowanceExceeded ?? false;
  const publicErrorCode = brandImagePublicErrorCode(errorCode);
  const detail =
    options.debugMessage || options.classified?.message || publicErrorCode;
  const httpStatus = options.httpStatus ?? options.classified?.providerStatus;
  const step = options.step ?? 'start';
  logBrandImageFailure(step, {
    kind,
    errorCode,
    httpStatus,
    message: detail.slice(0, 400),
  });
  const clientDebug = buildOnboardingClientDebugError({
    step,
    httpStatus,
    code: options.classified?.providerCode || errorCode,
    message:
      options.classified?.providerMessage?.trim() ||
      (httpStatus ? `${detail} (HTTP ${httpStatus})` : detail),
  });
  return attachOnboardingResponseMeta(
    {
      ok: false as const,
      status: 'failed' as const,
      errorCode,
      publicErrorCode,
      allowanceExceeded,
      pricingNote: imageGenerationPricingNote(),
      state: stateAfterBrandImageFailure(state, kind, errorCode, clientDebug),
    },
    {
      step,
      httpStatus,
      code: errorCode,
    },
    options.classified ?? new Error(options.debugMessage || detail)
  );
}

export function httpStatusForImageGenerationFailurePayload(
  payload: ReturnType<typeof imageGenerationFailurePayload>
): number {
  return httpStatusForBrandImageFailure(payload.errorCode, Boolean(payload.allowanceExceeded));
}

export type { BrandImagePublicErrorCode };

/** Logo/banner generation is available when Cursor agent is configured (or mock API in dev). */
export function brandImageConfigured(): boolean {
  return mockApiEnabled() || cursorBrandImageAvailable();
}