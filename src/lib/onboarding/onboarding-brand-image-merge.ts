import type { OnboardingState } from './types';
import { hydrateOnboardingBrandImagesFromLocal } from './onboarding-brand-image-hydrate';

/** Keep client-side logo/banner blobs when the API returns stripped draft state. */
export function mergeOnboardingBrandImagesIntoState(
  serverState: OnboardingState,
  clientState: OnboardingState
): OnboardingState {
  return hydrateOnboardingBrandImagesFromLocal({
    ...serverState,
    logoDataUrl: serverState.logoDataUrl || clientState.logoDataUrl,
    bannerDataUrl: serverState.bannerDataUrl || clientState.bannerDataUrl,
    generatedLogoCandidates:
      serverState.generatedLogoCandidates ?? clientState.generatedLogoCandidates,
    generatedBannerCandidates:
      serverState.generatedBannerCandidates ?? clientState.generatedBannerCandidates,
  });
}