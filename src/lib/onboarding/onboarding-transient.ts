import type { OnboardingState } from './types';

/** Fields that mean “work in progress” for chat / brand images — drop on hard reset. */
export function clearTransientOnboardingState<S extends OnboardingState>(state: S): S {
  return {
    ...state,
    pendingImageGeneration: undefined,
    brandImageCursorJob: undefined,
    brandImageGenerationStartedAt: undefined,
    imageGenerationError: undefined,
    brandingStep:
      state.brandingStep === 'logo_describe' || state.brandingStep === 'banner_describe'
        ? undefined
        : state.brandingStep,
    logoDescribeRegenerate: undefined,
    bannerDescribeRegenerate: undefined,
  };
}

export type OnboardingSessionToken = number;

export function initialOnboardingSessionToken(): OnboardingSessionToken {
  return 0;
}

export function nextOnboardingSessionToken(current: OnboardingSessionToken): OnboardingSessionToken {
  return current + 1;
}

/** True when an async handler started at `started` may still mutate UI/state. */
export function shouldApplyOnboardingSession(
  started: OnboardingSessionToken,
  current: OnboardingSessionToken
): boolean {
  return started === current;
}