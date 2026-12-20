import type { OnboardingState } from '@/lib/onboarding/types';
import { isBrandImageFreeUsageKey } from '@/lib/onboarding/brand-image-generation-billing';
import {
  brandImageJobLogId,
  type OnboardingBrandImageCursorJob,
} from './onboarding-brand-image-cursor';
import {
  commitOnboardingBrandImageEdit,
  refundOnboardingBrandImageEdit,
} from './onboarding-ai-usage';
import { readBrandImageJobCache, writeBrandImageJobCache } from './brand-image-job-result-store';

import type { AiEditReservation } from './ai-usage-store';

const commitInflight = new Map<string, Promise<{ usageCommitted: true } & AiEditReservation>>();

/** Consume one edit after successful image generation (skip if already committed). */
export async function commitBrandImageGenerationUsage(
  usageKey: string,
  job?: Pick<
    OnboardingBrandImageCursorJob,
    | 'agentId'
    | 'runId'
    | 'usageCommitted'
    | 'requestId'
    | 'consumptionId'
    | 'backendCommitted'
    | 'backendRefundAmounts'
    | 'onboardingSessionToken'
    | 'chargesUsage'
  >
): Promise<{ usageCommitted: true } & AiEditReservation> {
  if (!usageKey || isBrandImageFreeUsageKey(usageKey) || job?.chargesUsage === false) {
    return { usageCommitted: true, requestId: job?.requestId ?? '', consumptionId: '', backendCommitted: false };
  }
  if (job?.usageCommitted) {
    return {
      usageCommitted: true,
      requestId: job.requestId ?? '',
      consumptionId: job.consumptionId ?? '',
      backendCommitted: job.backendCommitted,
    };
  }
  if (job?.consumptionId) {
    return {
      usageCommitted: true,
      requestId: job.requestId ?? '',
      consumptionId: job.consumptionId ?? '',
      backendCommitted: job.backendCommitted,
      backendRefundAmounts: job.backendRefundAmounts,
      onboardingSessionToken: job.onboardingSessionToken,
    };
  }

  const lockKey = job?.agentId && job?.runId ? brandImageJobLogId(job as OnboardingBrandImageCursorJob) : usageKey;
  const existing = commitInflight.get(lockKey);
  if (existing) return existing;

  const work = (async () => {
    if (job?.agentId && job?.runId) {
      const cached = await readBrandImageJobCache(job);
      if (cached?.status === 'done' && cached.usageCommitted) {
        return {
          usageCommitted: true as const,
          requestId: job.requestId ?? '',
          consumptionId: job.consumptionId ?? '',
          backendCommitted: job.backendCommitted,
          backendRefundAmounts: job.backendRefundAmounts,
          onboardingSessionToken: job.onboardingSessionToken,
        };
      }
    }
    const committed = await commitOnboardingBrandImageEdit(usageKey);
    if (job?.agentId && job?.runId) {
      const cached = await readBrandImageJobCache(job);
      if (cached?.status === 'done' && !cached.usageCommitted) {
        await writeBrandImageJobCache(job, { ...cached, usageCommitted: true });
      }
    }
    return { usageCommitted: true as const, ...committed };
  })();

  commitInflight.set(lockKey, work);
  try {
    return await work;
  } finally {
    commitInflight.delete(lockKey);
  }
}

export async function refundLegacyBrandImageUsage(
  job?: Pick<
    OnboardingBrandImageCursorJob,
    | 'usageKey'
    | 'requestId'
    | 'consumptionId'
    | 'backendCommitted'
    | 'usageCommitted'
    | 'backendRefundAmounts'
    | 'onboardingSessionToken'
  >
): Promise<void> {
  if (job?.usageCommitted) return;
  if (!job?.consumptionId && !job?.backendCommitted) return;
  await refundOnboardingBrandImageEdit(job.usageKey, {
    requestId: job.requestId ?? '',
    consumptionId: job.consumptionId ?? '',
    backendCommitted: job.backendCommitted,
    backendRefundAmounts: job.backendRefundAmounts,
    onboardingSessionToken: job.onboardingSessionToken,
  });
}

export function stateWithCommittedBrandImageUsage(
  state: OnboardingState,
  usageKey: string,
  commit: { usageCommitted: true } & AiEditReservation
): OnboardingState {
  const job = state.brandImageCursorJob;
  if (job && job.usageKey === usageKey) {
    return {
      ...state,
      brandImageCursorJob: {
        ...job,
        usageCommitted: true,
        requestId: commit.requestId || job.requestId,
        consumptionId: commit.consumptionId || job.consumptionId,
        backendCommitted: commit.backendCommitted ?? job.backendCommitted,
        backendRefundAmounts: commit.backendRefundAmounts ?? job.backendRefundAmounts,
        onboardingSessionToken: commit.onboardingSessionToken ?? job.onboardingSessionToken,
      },
    };
  }
  return state;
}