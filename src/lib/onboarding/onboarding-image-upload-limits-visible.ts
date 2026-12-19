import type { OnboardingState } from './types';

/** JPEG/PNG limits hint belongs next to upload controls only — not on unrelated steps (e.g. plan pick). */
export function onboardingImageUploadLimitsVisible(state: OnboardingState): boolean {
  if (state.imageGenerationError) return true;
  if (state.phase === 'logo') return true;
  if (state.phase === 'products' && state.productCollectStep === 'photo') return true;
  if (state.brandingStep === 'logo_pick' || state.brandingStep === 'banner_pick') return true;
  return false;
}