import type { OnboardingState } from '@/lib/onboarding/types';
import type { OnboardingBrandImageCursorJob } from './onboarding-brand-image-cursor';
import { stateAfterBrandImages } from './onboarding-brand-image-cursor';
import { packBrandImageCandidatesForClient } from './brand-image-candidate-pack';
import { attachOnboardingResponseMeta } from './onboarding-api-response';
import {
  brandImageGenerationDoneChargesUsage,
  brandImageGenerationPricingNote,
} from '@/lib/onboarding/brand-image-generation-billing';

export async function onboardingBrandImageDoneJson(params: {
  kind: 'logo' | 'banner';
  state: OnboardingState;
  imageDataUrls: string[];
  job?: OnboardingBrandImageCursorJob;
  chargesUsage?: boolean;
  extra?: Record<string, unknown>;
}) {
  const packed = await packBrandImageCandidatesForClient({
    kind: params.kind,
    dataUrls: params.imageDataUrls,
    job: params.job,
  });
  const state = stateAfterBrandImages(
    params.state,
    params.kind,
    packed.previewUrls,
    packed.setId
  );
  return attachOnboardingResponseMeta({
    ok: true as const,
    status: 'done' as const,
    imageUrls: packed.previewUrls,
    candidateFullUrls: packed.fullUrls,
    candidateFullSizes: packed.fullSizes,
    brandImageCandidateSetId: packed.setId,
    pricingNote: brandImageGenerationPricingNote(
      state.chatLanguage,
      brandImageGenerationDoneChargesUsage({
        chargesUsage: params.chargesUsage,
        job: params.job,
      })
    ),
    state,
    ...params.extra,
  });
}