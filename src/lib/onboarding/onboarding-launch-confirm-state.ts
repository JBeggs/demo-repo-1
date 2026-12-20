import type { OnboardingState } from './types';
import { mergeOnboardingStates } from './sanitize-draft';

/** Merge saved server draft with POST body; secrets and blobs stay on the client body. */
export function mergeOnboardingStateForConfirm(
  bodyState: OnboardingState,
  draftState?: OnboardingState | null
): OnboardingState {
  if (!draftState) return bodyState;
  const merged = mergeOnboardingStates(draftState, bodyState);
  return {
    ...merged,
    password: bodyState.password || merged.password,
    accessToken: bodyState.accessToken ?? merged.accessToken,
    refreshToken: bodyState.refreshToken ?? merged.refreshToken,
    logoDataUrl: bodyState.logoDataUrl ?? draftState.logoDataUrl,
    bannerDataUrl: bodyState.bannerDataUrl ?? draftState.bannerDataUrl,
    generatedLogoCandidates:
      bodyState.generatedLogoCandidates ?? draftState.generatedLogoCandidates,
    generatedBannerCandidates:
      bodyState.generatedBannerCandidates ?? draftState.generatedBannerCandidates,
  };
}