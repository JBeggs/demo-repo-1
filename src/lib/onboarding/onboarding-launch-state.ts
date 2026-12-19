import type { OnboardingState } from './types';
import { loadOnboardingProgress } from './onboarding-persist';
import { mergeOnboardingStatePreservingBrowserFields } from './onboarding-browser-owned-state';
import {
  analyzeProductImageMerge,
  buildOnboardingLaunchDiagnostics,
  logOnboardingLaunchDiagnostics,
} from './onboarding-launch-diagnostics';

/**
 * Owner login/register uses `state.email` + `state.password` (never `contactEmail`).
 * Merge persisted browser progress so launch matches the latest review edits.
 */
export function resolveOnboardingStateForLaunch(
  live: OnboardingState
): OnboardingState {
  const persisted = loadOnboardingProgress();
  if (!persisted?.state) {
    const productImageMerge = analyzeProductImageMerge(live, live.products);
    logOnboardingLaunchDiagnostics(
      buildOnboardingLaunchDiagnostics({
        step: 'resolve_for_launch',
        inMemory: live,
        merged: live,
        productImageMerge,
      })
    );
    return live;
  }
  const merged: OnboardingState = {
    ...persisted.state,
    ...live,
  };
  // `live` holds password, tokens, and image data URLs; persisted localStorage does not.
  const resolved = mergeOnboardingStatePreservingBrowserFields(live, merged);
  const productImageMerge = analyzeProductImageMerge(live, resolved.products);
  logOnboardingLaunchDiagnostics(
    buildOnboardingLaunchDiagnostics({
      step: 'resolve_for_launch',
      inMemory: live,
      persisted: persisted.state,
      merged: resolved,
      productImageMerge,
    })
  );
  return resolved;
}

export function ownerAccountEmailForLaunch(state: OnboardingState): string | undefined {
  return state.email?.trim() || undefined;
}