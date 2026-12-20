import type { OnboardingState } from './types';
import type { OnboardingBrandImageCursorJob } from '@/lib/server/onboarding-brand-image-cursor';

/** True only when local persisted job metadata is unusable (not a time-based cutoff). */
export function brandImageCursorJobIsStale(
  job: OnboardingBrandImageCursorJob | undefined
): boolean {
  return !job?.startedAt;
}

/** Drop in-flight brand-image fields before writing onboarding progress to localStorage. */
export function stripBrandImageFlightForLocalStorage(state: OnboardingState): OnboardingState {
  const next = { ...state };
  delete next.brandImageCursorJob;
  delete next.pendingImageGeneration;
  delete next.brandImageGenerationStartedAt;
  return next;
}

export function shouldClearBrandImageJobBeforeStart(
  pending: 'logo' | 'banner',
  job: OnboardingBrandImageCursorJob | undefined
): boolean {
  if (!job) return false;
  if (brandImageCursorJobIsStale(job)) return true;
  if (job.kind !== pending) return true;
  return false;
}

/** True when a non-stale job would block a new start for the same kind. */
export function brandImageJobBlocksNewStart(
  pending: 'logo' | 'banner',
  job: OnboardingBrandImageCursorJob | undefined
): boolean {
  return Boolean(job && !brandImageCursorJobIsStale(job) && job.kind === pending);
}