import type { OnboardingState } from './types';
import { latestOnboardingImageAttachment } from './onboarding-image-attachments';

/** Reattach logo/banner data URLs from browser storage after draft sync stripped blobs. */
export function hydrateOnboardingBrandImagesFromLocal(state: OnboardingState): OnboardingState {
  let next = state;
  if (!next.logoDataUrl?.trim() && next.logoStoredLocally) {
    const logo = latestOnboardingImageAttachment('logo');
    if (logo) next = { ...next, logoDataUrl: logo };
  }
  if (!next.bannerDataUrl?.trim() && next.bannerStoredLocally) {
    const banner = latestOnboardingImageAttachment('banner');
    if (banner) next = { ...next, bannerDataUrl: banner };
  }
  return next;
}