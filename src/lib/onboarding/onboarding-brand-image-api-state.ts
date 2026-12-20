import type { OnboardingState } from './types';
import { readBrandImageCursorJob } from './onboarding-brand-image-job-storage';

/** Fields the generate-images POST route reads (nothing else). */
export type BrandImageStartApiState = {
  phase?: OnboardingState['phase'];
  companyName?: string;
  whatYouSell?: string;
  description?: string;
  brandColor?: string;
  secondaryColor?: string;
  logoGenerationNotes?: string;
  bannerGenerationNotes?: string;
  chatLanguage?: string;
  brandingStep?: OnboardingState['brandingStep'];
  logoDescribeRegenerate?: boolean;
  bannerDescribeRegenerate?: boolean;
  brandImageGenerationCompleted?: OnboardingState['brandImageGenerationCompleted'];
};

export type BrandImageStatusApiState = {
  brandImageCursorJob?: OnboardingState['brandImageCursorJob'];
};

const MAX_NOTES_LEN = 600;

function trimNotes(notes?: string): string | undefined {
  if (!notes?.trim()) return undefined;
  return notes.trim().slice(0, MAX_NOTES_LEN);
}

/** Minimal body for POST /api/onboarding/generate-images (never images or full draft). */
export function stateForBrandImageStartRequest(state: OnboardingState): BrandImageStartApiState {
  return {
    phase: state.phase,
    companyName: state.companyName?.trim() || undefined,
    whatYouSell: state.whatYouSell?.trim() || undefined,
    description: state.description?.trim()?.slice(0, 500) || undefined,
    brandColor: state.brandColor,
    secondaryColor: state.secondaryColor,
    logoGenerationNotes: trimNotes(state.logoGenerationNotes),
    bannerGenerationNotes: trimNotes(state.bannerGenerationNotes),
    chatLanguage: state.chatLanguage,
    brandingStep: state.brandingStep,
    logoDescribeRegenerate: state.logoDescribeRegenerate,
    bannerDescribeRegenerate: state.bannerDescribeRegenerate,
    brandImageGenerationCompleted: state.brandImageGenerationCompleted,
  };
}

/** Minimal body for POST /api/onboarding/generate-images/status — job id only. */
export function stateForBrandImageStatusRequest(
  state: OnboardingState
): BrandImageStatusApiState {
  const job = state.brandImageCursorJob ?? readBrandImageCursorJob();
  if (!job) return {};
  return {
    brandImageCursorJob: {
      kind: job.kind,
      agentId: job.agentId,
      runId: job.runId,
      fileStem: job.fileStem,
      modelUsed: job.modelUsed,
      startedAt: job.startedAt,
      usageKey: job.usageKey,
      chargesUsage: job.chargesUsage,
      consumptionId: job.consumptionId,
      backendCommitted: job.backendCommitted,
      usageCommitted: job.usageCommitted,
    },
  };
}

/** @deprecated use stateForBrandImageStartRequest / stateForBrandImageStatusRequest */
export function stateForBrandImageApiRequest(state: OnboardingState): OnboardingState {
  return {
    ...stateForBrandImageStartRequest(state),
    ...stateForBrandImageStatusRequest(state),
  } as OnboardingState;
}

export function estimateBrandImageStartBodyBytes(kind: 'logo' | 'banner', state: OnboardingState): number {
  const body = JSON.stringify({
    kind,
    state: stateForBrandImageStartRequest(state),
  });
  return new TextEncoder().encode(body).length;
}