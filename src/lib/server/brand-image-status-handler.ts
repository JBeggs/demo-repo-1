import type { OnboardingState } from '@/lib/onboarding/types';
import {
  brandImageJobLogId,
  pollOnboardingBrandImageCursorJob,
  type OnboardingBrandImageCursorJob,
} from './onboarding-brand-image-cursor';
import {
  clearBrandImageJobCache,
  readBrandImageJobCache,
  writeBrandImageJobCache,
  type BrandImageJobCacheDone,
} from './brand-image-job-result-store';
import { onboardingBrandImageDoneJson } from './brand-image-done-response';
import { imageGenerationFailurePayload } from './onboarding-generate-images-shared';
import {
  commitBrandImageGenerationUsage,
  refundLegacyBrandImageUsage,
  stateWithCommittedBrandImageUsage,
} from './onboarding-brand-image-usage';
import {
  brandImageGenerationPricingNote,
  brandImageJobChargesUsage,
} from '@/lib/onboarding/brand-image-generation-billing';
import { attachOnboardingResponseMeta } from './onboarding-api-response';
import { stateAfterBrandImages } from './onboarding-brand-image-cursor';
import { brandImageErrorLogFields } from './brand-image-public-error';
import { AiImageGenerationError } from './ai-image-errors';

async function responseFromCacheDone(
  kind: 'logo' | 'banner',
  state: OnboardingState,
  job: OnboardingBrandImageCursorJob,
  cached: BrandImageJobCacheDone
) {
  const commit = await commitBrandImageGenerationUsage(job.usageKey, job);
  const stateWithUsage = stateWithCommittedBrandImageUsage(state, job.usageKey, commit);
  const merged = stateAfterBrandImages(
    stateWithUsage,
    kind,
    cached.previewUrls,
    cached.setId
  );
  return attachOnboardingResponseMeta({
    ok: true as const,
    status: 'done' as const,
    imageUrls: cached.previewUrls,
    candidateFullUrls: cached.fullUrls,
    candidateFullSizes: cached.fullSizes,
    brandImageCandidateSetId: cached.setId,
    pricingNote: brandImageGenerationPricingNote(
      merged.chatLanguage,
      brandImageJobChargesUsage(job)
    ),
    state: merged,
  });
}

/** Status POST: prefer cached done; otherwise poll Cursor once (authoritative). */
export async function handleBrandImageStatusRequest(
  state: OnboardingState
): Promise<Record<string, unknown>> {
  const job = state.brandImageCursorJob;
  if (!job) {
    throw new Error('brand_image_job_missing');
  }
  const kind = job.kind;

  let cached = await readBrandImageJobCache(job);
  if (cached?.status === 'failed') {
    console.warn('[onboarding/generate-images/status]', {
      kind,
      jobId: brandImageJobLogId(job),
      runId: job.runId,
      mode: 'ignore_stale_failed_cache',
      ...brandImageErrorLogFields(cached.errorCode),
      cachedMessage: cached.message?.slice(0, 200),
    });
    await clearBrandImageJobCache(job);
    cached = null;
  }

  if (cached?.status === 'done') {
    console.info('[onboarding/generate-images/status]', {
      kind,
      jobId: brandImageJobLogId(job),
      runId: job.runId,
      mode: 'cache_hit_done',
    });
    return responseFromCacheDone(kind, state, job, cached);
  }

  const polled = await pollOnboardingBrandImageCursorJob(job);
  console.info('[onboarding/generate-images/status]', {
    kind,
    jobId: brandImageJobLogId(job),
    runId: job.runId,
    mode: 'cursor_poll',
    pollStatus: polled.status,
    runStatus:
      polled.status === 'running'
        ? polled.runStatus
        : polled.status === 'failed'
          ? polled.error.code
          : 'done',
  });
  if (polled.status === 'running') {
    await writeBrandImageJobCache(job, {
      status: 'running',
      updatedAt: new Date().toISOString(),
      runStatus: polled.runStatus,
    });
    return attachOnboardingResponseMeta({
      ok: true,
      status: 'running',
      runStatus: polled.runStatus,
      pricingNote: brandImageGenerationPricingNote(
        state.chatLanguage,
        brandImageJobChargesUsage(job)
      ),
      state,
    });
  }

  if (polled.status === 'failed') {
    const cursorCode = polled.error.code;
    await refundLegacyBrandImageUsage(job);
    return imageGenerationFailurePayload(kind, state, cursorCode, {
      step: polled.failureStep ?? 'cursor_poll',
      classified: polled.error,
      debugMessage: polled.error.message,
    });
  }

  const commit = await commitBrandImageGenerationUsage(job.usageKey, job);
  const stateWithUsage = stateWithCommittedBrandImageUsage(state, job.usageKey, commit);

  const json = await onboardingBrandImageDoneJson({
    kind,
    state: stateWithUsage,
    imageDataUrls: polled.images,
    job,
  });
  const body = json as {
    imageUrls?: string[];
    candidateFullUrls?: string[];
    candidateFullSizes?: { width: number; height: number }[];
    brandImageCandidateSetId?: string;
  };
  await writeBrandImageJobCache(job, {
    status: 'done',
    updatedAt: new Date().toISOString(),
    imageDataUrls: polled.images,
    previewUrls: body.imageUrls || [],
    fullUrls: body.candidateFullUrls || [],
    fullSizes: body.candidateFullSizes || [],
    setId: body.brandImageCandidateSetId || '',
    usageCommitted: true,
  });

  return json;
}

export function classifyBrandImageStatusError(err: unknown): AiImageGenerationError {
  return err instanceof AiImageGenerationError
    ? err
    : new AiImageGenerationError(
        'image_provider_error',
        err instanceof Error ? err.message : 'failed'
      );
}