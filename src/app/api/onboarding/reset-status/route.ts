import { NextResponse } from 'next/server';
import { loadSiteConfigFromDisk } from '@/lib/server/load-site-config';
import { PublishAuthError } from '@/lib/server/publish-auth';
import { assertOwnerForSiteReset } from '@/lib/server/site-reset-owner-auth';
import {
  getSiteResetTask,
  isSiteResetApproved,
  isSiteResetPending,
} from '@/lib/server/site-reset-tasks';
import { readSiteResetProgress, setSiteResetProgressStep } from '@/lib/server/site-reset-progress';
import { BackendApiError } from '@/lib/server/backend-api-error';
import { backendHttpErrorMessage, httpStatusFromBackendErrorMessage } from '@/lib/server/backend-http';
import { attachOnboardingResponseMeta } from '@/lib/server/onboarding-api-response';
import { siteResetLookupErrorResponse } from '@/lib/server/onboarding-reset-route-errors';
import {
  siteResetFailedStatusBody,
  siteResetStuckPublishedStatusBody,
} from '@/lib/server/site-reset-stuck-published';
import {
  siteResetVercelWaitTimedOut,
  siteResetVercelWaitTimeoutUserMessage,
} from '@/lib/server/site-reset-publish';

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

function routeErrorFromThrown(err: unknown): { error: string; status: number } {
  if (err instanceof BackendApiError && err.upstream) {
    return {
      error: backendHttpErrorMessage(err.upstream.httpStatus, err.upstream.path),
      status: err.upstream.httpStatus,
    };
  }
  const message = err instanceof Error ? err.message : 'Reset status unavailable';
  return {
    error: message,
    status: httpStatusFromBackendErrorMessage(message),
  };
}

function progressResponse(
  taskId: string,
  removeProducts: boolean,
  progress: NonNullable<Awaited<ReturnType<typeof readSiteResetProgress>>>
) {
  const { step, error, publishCommitSha, executedSteps } = progress;
  if (step === 'failed') {
    return NextResponse.json(
      siteResetFailedStatusBody(taskId, removeProducts, error || 'Site reset failed.', step, {
        publishCommitSha,
        executedSteps,
      })
    );
  }
  if (step === 'complete') {
    return NextResponse.json({
      phase: 'complete' as const,
      taskId,
      step,
      removeProducts,
      publishCommitSha,
      executedSteps,
      message: 'Your site is ready for fresh setup.',
      redirectTo: '/',
    });
  }
  return NextResponse.json({
    phase: 'executing' as const,
    taskId,
    step,
    removeProducts,
    publishCommitSha,
    executedSteps,
  });
}

export async function GET(request: Request) {
  try {
    const owner = await assertOwnerForSiteReset(request);

    const configured = Boolean(await loadSiteConfigFromDisk());
    const lookup = await getSiteResetTask(owner.accessToken, owner.companyId);
    if (!lookup.ok) {
      return siteResetLookupErrorResponse(lookup);
    }
    const task = lookup.task;

    if (!configured) {
      if (task) {
        const removeProducts = Boolean(task.metadata.remove_products);
        const progress = await readSiteResetProgress(owner.companyId);
        if (progress && progress.taskId === task.id && progress.step === 'failed') {
          return progressResponse(task.id, removeProducts, progress);
        }
        if (
          (progress && progress.taskId === task.id && progress.step === 'complete') ||
          task.metadata.reset_applied
        ) {
          return progressResponse(
            task.id,
            removeProducts,
            progress && progress.taskId === task.id
              ? progress
              : {
                  taskId: task.id,
                  step: 'complete',
                  removeProducts,
                  updatedAt: Date.now(),
                }
          );
        }
        if (progress && progress.taskId === task.id) {
          return progressResponse(task.id, removeProducts, progress);
        }
      }
      return NextResponse.json({ phase: 'not_launched' });
    }

    if (!task) {
      return NextResponse.json({ phase: 'none' });
    }

    const removeProducts = Boolean(task.metadata.remove_products);
    const progress = await readSiteResetProgress(owner.companyId);

    if (progress && progress.taskId === task.id) {
      if (progress.step === 'failed') {
        return progressResponse(task.id, removeProducts, progress);
      }
      if (progress.step === 'complete') {
        return progressResponse(task.id, removeProducts, progress);
      }
      if (progress.step === 'waiting_vercel') {
        const liveConfigured = Boolean(await loadSiteConfigFromDisk());
        if (!liveConfigured) {
          await setSiteResetProgressStep(owner.companyId, {
            taskId: task.id,
            step: 'complete',
            removeProducts,
            publishCommitSha: progress.publishCommitSha,
          });
          const done = await readSiteResetProgress(owner.companyId);
          return progressResponse(
            task.id,
            removeProducts,
            done ?? { ...progress, step: 'complete', updatedAt: Date.now() }
          );
        }
        if (siteResetVercelWaitTimedOut(progress)) {
          await setSiteResetProgressStep(owner.companyId, {
            taskId: task.id,
            step: 'failed',
            removeProducts,
            error: siteResetVercelWaitTimeoutUserMessage(),
            publishCommitSha: progress.publishCommitSha,
          });
          const failed = await readSiteResetProgress(owner.companyId);
          return progressResponse(
            task.id,
            removeProducts,
            failed ?? {
              ...progress,
              step: 'failed',
              error: siteResetVercelWaitTimeoutUserMessage(),
              updatedAt: Date.now(),
            }
          );
        }
        return progressResponse(task.id, removeProducts, progress);
      }
      return progressResponse(task.id, removeProducts, progress);
    }

    if (task.metadata.reset_applied) {
      const liveConfigured = Boolean(await loadSiteConfigFromDisk());
      if (!liveConfigured) {
        return progressResponse(task.id, removeProducts, {
          taskId: task.id,
          step: 'complete',
          removeProducts,
          updatedAt: Date.now(),
        });
      }
      if (progress?.taskId === task.id && progress.publishCommitSha) {
        return progressResponse(task.id, removeProducts, progress);
      }
      console.error(
        '[site-reset] reset_applied but live site still published with no publish commit',
        { companyId: owner.companyId, taskId: task.id }
      );
      return NextResponse.json(siteResetStuckPublishedStatusBody(task.id, removeProducts));
    }

    if (isSiteResetPending(task)) {
      return NextResponse.json({
        phase: 'pending',
        taskId: task.id,
        removeProducts,
        message: "Reset requested — we'll confirm payment and reset your site.",
      });
    }

    if (isSiteResetApproved(task)) {
      return NextResponse.json({
        phase: 'approved',
        taskId: task.id,
        removeProducts,
      });
    }

    if (task.status === 'done' && task.metadata.approved !== true) {
      return NextResponse.json({
        phase: 'pending',
        taskId: task.id,
        removeProducts,
        message:
          "Reset requested — we'll confirm payment and reset your site.",
      });
    }

    return NextResponse.json({
      phase: 'none',
      taskId: task.id,
      removeProducts,
    });
  } catch (err) {
    if (err instanceof PublishAuthError) {
      if (err.status === 401) {
        return ownerAuthRequiredResponse(err.message);
      }
      return NextResponse.json(
        attachOnboardingResponseMeta(
          { error: err.message },
          { httpStatus: err.status, code: 'reset_status_auth_failed' },
          err
        ),
        { status: err.status }
      );
    }
    const { error, status } = routeErrorFromThrown(err);
    return NextResponse.json(
      attachOnboardingResponseMeta(
        { error },
        { httpStatus: status, code: 'reset_status_failed' },
        err
      ),
      { status }
    );
  }
}