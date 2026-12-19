import { NextResponse } from 'next/server';
import { loadSiteConfigFromDisk } from '@/lib/server/load-site-config';
import { PublishAuthError } from '@/lib/server/publish-auth';
import { assertOwnerForSiteReset } from '@/lib/server/site-reset-owner-auth';
import {
  getSiteResetTask,
  isSiteResetApproved,
} from '@/lib/server/site-reset-tasks';
import { runSiteResetWorkflow } from '@/lib/server/run-site-reset-workflow';
import { SiteResetExecutionError } from '@/lib/server/site-reset-execution-error';
import { readSiteResetProgress } from '@/lib/server/site-reset-progress';
import { BackendApiError } from '@/lib/server/backend-api-error';
import { backendHttpErrorMessage, httpStatusFromBackendErrorMessage } from '@/lib/server/backend-http';
import { attachOnboardingResponseMeta } from '@/lib/server/onboarding-api-response';
import { siteResetLookupErrorResponse } from '@/lib/server/onboarding-reset-route-errors';

function routeErrorFromThrown(err: unknown): { error: string; status: number } {
  if (err instanceof BackendApiError && err.upstream) {
    return {
      error: backendHttpErrorMessage(err.upstream.httpStatus, err.upstream.path),
      status: err.upstream.httpStatus,
    };
  }
  const message = err instanceof Error ? err.message : 'Site reset failed.';
  return {
    error: message,
    status: httpStatusFromBackendErrorMessage(message),
  };
}

export async function POST(request: Request) {
  try {
    const owner = await assertOwnerForSiteReset(request);

    const lookup = await getSiteResetTask(owner.accessToken, owner.companyId);
    if (!lookup.ok) {
      return siteResetLookupErrorResponse(lookup);
    }
    const task = lookup.task;
    if (!task) {
      return NextResponse.json({ error: 'No site reset task found.' }, { status: 404 });
    }

    const approved = isSiteResetApproved(task);
    const appliedWaiting =
      task.metadata.reset_applied &&
      (await readSiteResetProgress(owner.companyId))?.taskId === task.id;

    if (!approved && !appliedWaiting) {
      return NextResponse.json(
        { error: 'Site reset is not approved for execution yet.' },
        { status: 409 }
      );
    }

    const outcome = await runSiteResetWorkflow({
      accessToken: owner.accessToken,
      companyId: owner.companyId,
      task,
    });

    const progress = await readSiteResetProgress(owner.companyId);
    return NextResponse.json({
      ok: true,
      outcome,
      taskId: task.id,
      step: progress?.step ?? (outcome === 'complete' ? 'complete' : 'waiting_vercel'),
      removeProducts: Boolean(task.metadata.remove_products),
      publishCommitSha: progress?.publishCommitSha,
      executedSteps: progress?.executedSteps,
    });
  } catch (err) {
    if (err instanceof PublishAuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    let error: string;
    let status: number;
    let debugCause: unknown = err;
    if (err instanceof SiteResetExecutionError) {
      error = err.userMessage;
      status = 503;
      debugCause = err.debugMessage ? new Error(err.debugMessage) : err;
    } else {
      const routed = routeErrorFromThrown(err);
      error = routed.error;
      status = routed.status;
    }
    return NextResponse.json(
      attachOnboardingResponseMeta(
        { error },
        { httpStatus: status, code: 'site_reset_run_failed', message: err instanceof SiteResetExecutionError ? err.debugMessage : undefined },
        debugCause
      ),
      { status }
    );
  }
}