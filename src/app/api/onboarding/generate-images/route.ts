import { NextResponse } from 'next/server';
import { emptyOnboardingState, type OnboardingState } from '@/lib/onboarding/types';
import { stateForBrandImageStartRequest } from '@/lib/onboarding/onboarding-brand-image-api-state';
import { loadSiteConfigFromDisk } from '@/lib/server/load-site-config';
import { assertOnboardingBrandImageEditAllowed } from '@/lib/server/onboarding-ai-usage';
import { commitBrandImageGenerationUsage } from '@/lib/server/onboarding-brand-image-usage';
import { generateOnboardingBrandImages } from '@/lib/server/ai-image-client';
import { AiImageGenerationError } from '@/lib/server/ai-image-errors';
import { recordPaidExtra } from '@/lib/onboarding/onboarding-pricing';
import {
  brandImageFreeUsageKey,
  brandImageGenerationChargesUsage,
  brandImageGenerationPricingNote,
} from '@/lib/onboarding/brand-image-generation-billing';
import { mockApiEnabled } from '@/lib/server/mock-backend';
import {
  cursorBrandImageAvailable,
  mergeJobIntoState,
  startOnboardingBrandImageCursorJob,
  brandImageJobLogId,
} from '@/lib/server/onboarding-brand-image-cursor';
import {
  brandImageConfigured,
  httpStatusForImageGenerationFailurePayload,
  imageGenerationFailurePayload,
} from '@/lib/server/onboarding-generate-images-shared';
import { brandRepoCreateLogFields } from '@/lib/server/onboarding-brand-image-cursor';
import { brandImageErrorLogFields } from '@/lib/server/brand-image-public-error';
import { getBrandImageHealthReport } from '@/lib/server/onboarding-brand-image-health';
import { attachOnboardingResponseMeta } from '@/lib/server/onboarding-api-response';
import { onboardingBrandImageDoneJson } from '@/lib/server/brand-image-done-response';
import {
  clearBrandImageJobCache,
  writeBrandImageJobCache,
} from '@/lib/server/brand-image-job-result-store';
import { logBrandImageFailure } from '@/lib/server/brand-image-debug';

/** Start Cursor agent + reserve usage; full image work continues via status polling. */
export const maxDuration = 60;

export async function POST(request: Request) {
  const configured = await loadSiteConfigFromDisk();
  if (configured) {
    return NextResponse.json(
      attachOnboardingResponseMeta(
        { error: 'Site is already configured' },
        { httpStatus: 403, code: 'site_configured', message: 'Site is already configured' }
      ),
      { status: 403 }
    );
  }

  const body = (await request.json()) as {
    kind: 'logo' | 'banner';
    state?: OnboardingState;
  };
  const kind = body.kind;
  if (kind !== 'logo' && kind !== 'banner') {
    return NextResponse.json(
      attachOnboardingResponseMeta(
        { error: 'Invalid image kind.' },
        { httpStatus: 400, code: 'invalid_kind', message: 'kind must be logo or banner' }
      ),
      { status: 400 }
    );
  }

  const state: OnboardingState = {
    ...emptyOnboardingState(),
    ...stateForBrandImageStartRequest(body.state || emptyOnboardingState()),
  };

  const chargesUsage = brandImageGenerationChargesUsage(state, kind);
  const pricingNote = brandImageGenerationPricingNote(state.chatLanguage, chargesUsage);

  const inFlightJob = (body.state as OnboardingState | undefined)?.brandImageCursorJob;
  if (inFlightJob && inFlightJob.kind === kind) {
    await clearBrandImageJobCache(inFlightJob);
  }
  const businessName = state.companyName || 'My shop';
  const whatYouSell = state.whatYouSell || state.description || 'products and services';
  const ownerLogoNotes = kind === 'logo' ? state.logoGenerationNotes : undefined;
  const ownerBannerNotes = kind === 'banner' ? state.bannerGenerationNotes : undefined;

  let usageKey = chargesUsage ? '' : brandImageFreeUsageKey(kind);

  try {
    if (!brandImageConfigured() && !mockApiEnabled()) {
      const health = getBrandImageHealthReport();
      console.error('[onboarding/generate-images]', {
        kind,
        ...brandImageErrorLogFields('image_api_key_missing'),
        envPresent: health.env,
        capabilities: health.capabilities,
      });
      const fail = imageGenerationFailurePayload(kind, state, 'image_api_key_missing', {
        step: 'start',
        debugMessage: 'CURSOR_API_KEY not configured',
      });
      return NextResponse.json(fail, {
        status: httpStatusForImageGenerationFailurePayload(fail),
      });
    }

    let allowanceStatus: Awaited<ReturnType<typeof assertOnboardingBrandImageEditAllowed>>['status'] | undefined;
    if (chargesUsage) {
      const allowance = await assertOnboardingBrandImageEditAllowed();
      usageKey = allowance.usageKey;
      allowanceStatus = allowance.status;
      if (!allowance.allowed) {
        console.error('[onboarding/generate-images]', {
          kind,
          ...brandImageErrorLogFields('image_allowance_exceeded'),
          monthlyUsed: allowance.status.monthlyUsed,
          monthlyLimit: allowance.status.monthlyLimit,
        });
        const fail = {
          ...imageGenerationFailurePayload(kind, state, 'image_allowance_exceeded', {
            step: 'start',
            allowanceExceeded: true,
            debugMessage: `remaining=${allowance.status.totalRemaining} used=${allowance.status.monthlyUsed}/${allowance.status.monthlyLimit} credits=${allowance.status.creditBalance}`,
          }),
          usage: allowance.status,
        };
        return NextResponse.json(fail, {
          status: httpStatusForImageGenerationFailurePayload(fail),
        });
      }
    }

    if (mockApiEnabled()) {
      const images = await generateOnboardingBrandImages({
        kind,
        businessName,
        whatYouSell,
        brandColor: state.brandColor,
        ownerLogoNotes,
        ownerBannerNotes,
        count: 3,
      });
      if (chargesUsage) {
        await commitBrandImageGenerationUsage(usageKey);
      }
      let nextState = state;
      if (chargesUsage) {
        const { state: withExtra } = recordPaidExtra(state, 'ai_image_generation');
        nextState = withExtra;
      }
      return NextResponse.json(
        await onboardingBrandImageDoneJson({
          kind,
          state: nextState,
          imageDataUrls: images,
          chargesUsage,
          extra: allowanceStatus ? { usage: allowanceStatus } : undefined,
        })
      );
    }

    if (cursorBrandImageAvailable()) {
      try {
        const job = await startOnboardingBrandImageCursorJob({
          kind,
          businessName,
          whatYouSell,
          brandColor: state.brandColor,
          ownerLogoNotes,
          ownerBannerNotes,
          usageKey,
          chargesUsage,
        });
        let nextState = state;
        if (chargesUsage) {
          const { state: withExtra } = recordPaidExtra(state, 'ai_image_generation');
          nextState = withExtra;
        }
        const merged = mergeJobIntoState(nextState, job);
        await writeBrandImageJobCache(job, {
          status: 'running',
          updatedAt: new Date().toISOString(),
        });
        console.info('[onboarding/generate-images]', {
          kind,
          mode: 'cursor_agent',
          jobId: brandImageJobLogId(job),
          runId: job.runId,
          modelUsed: job.modelUsed,
          chargesUsage,
          ...brandRepoCreateLogFields(),
        });
        return NextResponse.json(
          attachOnboardingResponseMeta({
            ok: true,
            status: 'running',
            pricingNote,
            state: merged,
          }),
          { status: 202 }
        );
      } catch (cursorErr) {
        const message = cursorErr instanceof Error ? cursorErr.message : String(cursorErr);
        const classified =
          cursorErr instanceof AiImageGenerationError
            ? cursorErr
            : new AiImageGenerationError('image_run_failed', message.slice(0, 300));
        const failBody = imageGenerationFailurePayload(kind, state, classified.code, {
          step: 'start_cursor_create',
          classified,
          debugMessage: classified.message,
        });
        return NextResponse.json(failBody, {
          status: httpStatusForImageGenerationFailurePayload(failBody),
        });
      }
    }

    const missingBody = imageGenerationFailurePayload(kind, state, 'image_api_key_missing', {
      step: 'start',
      debugMessage: 'Cursor brand-image agent not available',
    });
    return NextResponse.json(missingBody, {
      status: httpStatusForImageGenerationFailurePayload(missingBody),
    });
  } catch (err) {
    const classified =
      err instanceof AiImageGenerationError
        ? err
        : new AiImageGenerationError('image_provider_error', err instanceof Error ? err.message : 'failed');
    console.error('[onboarding/generate-images]', {
      kind,
      ...brandImageErrorLogFields(classified.code),
      providerStatus: classified.providerStatus,
      providerCode: classified.providerCode,
      providerMessage: classified.providerMessage?.slice(0, 200),
    });
    logBrandImageFailure('start', { kind, code: classified.code, message: classified.message });
    const failBody = imageGenerationFailurePayload(kind, state, classified.code, {
      step: 'start',
      classified,
      debugMessage: classified.message,
    });
    return NextResponse.json(failBody, {
      status: httpStatusForImageGenerationFailurePayload(failBody),
    });
  }
}