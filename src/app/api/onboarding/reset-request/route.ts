import { NextResponse } from 'next/server';
import { loadSiteConfigFromDisk } from '@/lib/server/load-site-config';
import { assertCanMutateSite } from '@/lib/server/onboarding-guard';
import { PublishAuthError } from '@/lib/server/publish-auth';
import {
  getSiteResetTask,
  isSiteResetPending,
  requestSiteResetTask,
} from '@/lib/server/site-reset-tasks';
import { SITE_RESET_FEE_ZAR } from '@/config/site-reset';
import { httpStatusFromBackendErrorMessage } from '@/lib/server/backend-http';
import { attachOnboardingResponseMeta } from '@/lib/server/onboarding-api-response';
import { onboardingProgressFailureMessage } from '@/lib/server/onboarding-progress-route';
import { siteResetLookupErrorResponse } from '@/lib/server/onboarding-reset-route-errors';

function ownerAuthRequiredResponse(message?: string) {
  const expired =
    !message ||
    message === 'Authentication required' ||
    message === 'Owner authentication required' ||
    message === 'Session expired';
  return NextResponse.json(
    {
      error: expired ? 'Your session expired — sign in again.' : message,
    },
    { status: 401 }
  );
}

export async function POST(request: Request) {
  try {
    const config = await loadSiteConfigFromDisk();
    if (!config) {
      return NextResponse.json({ error: 'Site is not launched yet' }, { status: 400 });
    }

    const { owner } = await assertCanMutateSite(request);
    if (!owner) {
      return ownerAuthRequiredResponse('Owner authentication required');
    }

    const existingLookup = await getSiteResetTask(owner.accessToken, owner.companyId);
    if (!existingLookup.ok) {
      return siteResetLookupErrorResponse(existingLookup);
    }
    if (isSiteResetPending(existingLookup.task)) {
      return NextResponse.json({
        ok: true,
        duplicate: true,
        message:
          "Reset already requested — we'll confirm payment and reset your site.",
      });
    }

    const body = (await request.json()) as { removeProducts?: boolean };
    const githubRepo = process.env.GITHUB_REPO;

    const result = await requestSiteResetTask({
      accessToken: owner.accessToken,
      companyId: owner.companyId,
      removeProducts: Boolean(body.removeProducts),
      companySlug: config.companySlug,
      githubRepo,
    });

    if (!result.ok) {
      return siteResetLookupErrorResponse(result);
    }

    return NextResponse.json({
      ok: true,
      created: result.created,
      feeZar: SITE_RESET_FEE_ZAR,
      message:
        "Reset requested — we'll confirm payment and reset your site.",
    });
  } catch (err) {
    if (err instanceof PublishAuthError) {
      if (err.status === 401) {
        return ownerAuthRequiredResponse(err.message);
      }
      return NextResponse.json(
        attachOnboardingResponseMeta(
          { error: err.message },
          { httpStatus: err.status, code: 'reset_auth_failed' },
          err
        ),
        { status: err.status }
      );
    }
    const message = onboardingProgressFailureMessage(err, 'Reset request failed');
    const status = httpStatusFromBackendErrorMessage(message);
    return NextResponse.json(
      attachOnboardingResponseMeta(
        { error: message },
        { httpStatus: status, code: 'reset_request_failed' },
        err
      ),
      { status }
    );
  }
}