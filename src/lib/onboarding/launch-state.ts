/** @deprecated Use onboarding-persist.ts */
import type { OnboardingState } from './types';
import {
  clearOnboardingProgress,
  loadOnboardingProgress,
  saveLaunchState as saveLaunchStateInner,
} from './onboarding-persist';

export function saveLaunchState(state: OnboardingState): void {
  saveLaunchStateInner(state);
}

export function loadLaunchState(): OnboardingState | null {
  return loadOnboardingProgress()?.state ?? null;
}

export function clearLaunchState(): void {
  clearOnboardingProgress();
}