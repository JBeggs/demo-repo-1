import type { OnboardingState } from './types';
import {
  BRAND_IMAGE_GENERATION_TIMEOUT_MS,
} from './brand-image-generation';
import type { OnboardingBrandImageCursorJob } from '@/lib/server/onboarding-brand-image-cursor';

/** Grace past client timeout — stale jobs block new starts and fail polls instantly. */
const STALE_JOB_GRACE_MS = 15_000;

export function brandImageCursorJobIsStale(
  job: OnboardingBrandImageCursorJob | undefined,
  now = Date.now()
): boolean {
  if (!job?.startedAt) return true;
  return now - job.startedAt > BRAND_IMAGE_GENERATION_TIMEOUT_MS + STALE_JOB_GRACE_MS;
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