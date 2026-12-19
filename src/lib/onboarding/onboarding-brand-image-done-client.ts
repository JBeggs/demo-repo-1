import type { OnboardingState } from './types';
import { stashBrandPreviewMemoryKeys } from './brand-image-preview-memory';
import {
  rememberBrandImageCandidateSizes,
  rememberBrandImageCandidateUrlPairs,
} from './onboarding-brand-image-candidate-client';

/** Apply a successful generate-images `done` payload on the client (memory-only previews). */
export function mergeBrandImageDoneIntoState(
  kind: 'logo' | 'banner',
  prior: OnboardingState,
  apiState: Partial<OnboardingState> | undefined,
  imageUrls: string[] | undefined,
  candidateFullUrls: string[] | undefined,
  candidateFullSizes?: { width: number; height: number }[]
): OnboardingState {
  const merged: OnboardingState = {
    ...prior,
    ...(apiState ?? {}),
    pendingImageGeneration: undefined,
    brandImageCursorJob: undefined,
    brandImageGenerationStartedAt: undefined,
    imageGenerationError: undefined,
  };

  const previews =
    kind === 'logo'
      ? apiState?.generatedLogoCandidates ?? imageUrls
      : apiState?.generatedBannerCandidates ?? imageUrls;

  if (previews?.length) {
    const memoryKeys = stashBrandPreviewMemoryKeys(previews);
    const fullKeys = candidateFullUrls?.length
      ? stashBrandPreviewMemoryKeys(candidateFullUrls)
      : memoryKeys;
    rememberBrandImageCandidateUrlPairs(memoryKeys, fullKeys);
    rememberBrandImageCandidateSizes(memoryKeys, candidateFullSizes);
    if (kind === 'logo') {
      merged.generatedLogoCandidates = memoryKeys;
      merged.brandingStep = apiState?.brandingStep ?? 'logo_pick';
      merged.phase = 'logo';
    } else {
      merged.generatedBannerCandidates = memoryKeys;
      merged.brandingStep = apiState?.brandingStep ?? 'banner_pick';
      merged.phase = 'logo';
    }
  }

  return merged;
}