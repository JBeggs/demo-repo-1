import type { OnboardingState } from './types';

/** Hard stop for in-chat spinner; server uses the same budget. */
export const BRAND_IMAGE_GENERATION_TIMEOUT_MS = 90_000;
export const BRAND_IMAGE_SLOW_HINT_MS = 20_000;
export const BRAND_IMAGE_POLL_INTERVAL_MS = 4000;
export function activeBrandImageGenerationKind(
  state: OnboardingState
): 'logo' | 'banner' | undefined {
  if (state.brandImageCursorJob) return state.brandImageCursorJob.kind;
  if (state.pendingImageGeneration) return state.pendingImageGeneration;
  return undefined;
}

export function brandImageGenerationStartedAt(state: OnboardingState): number | undefined {
  if (state.brandImageCursorJob?.startedAt) return state.brandImageCursorJob.startedAt;
  if (state.brandImageGenerationStartedAt) return state.brandImageGenerationStartedAt;
  return undefined;
}

export function brandImageGenerationInFlight(state: OnboardingState): boolean {
  return Boolean(activeBrandImageGenerationKind(state) && !state.imageGenerationError);
}

/** Which branding sub-step owns image errors right now (logo vs banner). */
export function currentBrandingImageSlot(state: OnboardingState): 'logo' | 'banner' | null {
  if (state.phase !== 'logo') return null;
  const step = state.brandingStep || 'logo_intro';
  if (step.startsWith('banner') || step === 'banner_pick') return 'banner';
  return 'logo';
}

export function shouldShowBrandImageGenerationError(state: OnboardingState): boolean {
  const err = state.imageGenerationError;
  if (!err) return false;
  const slot = currentBrandingImageSlot(state);
  return Boolean(slot && err.kind === slot);
}

/** Drop error UI and in-flight jobs for one image kind (e.g. after upload or phase change). */
export function clearBrandImageTransientsForKind(
  state: OnboardingState,
  kind: 'logo' | 'banner'
): OnboardingState {
  const next = { ...state };
  if (next.imageGenerationError?.kind === kind) {
    next.imageGenerationError = undefined;
  }
  if (next.pendingImageGeneration === kind) {
    next.pendingImageGeneration = undefined;
  }
  if (next.brandImageCursorJob?.kind === kind) {
    next.brandImageCursorJob = undefined;
  }
  if (!next.pendingImageGeneration && !next.brandImageCursorJob) {
    next.brandImageGenerationStartedAt = undefined;
  }
  return next;
}