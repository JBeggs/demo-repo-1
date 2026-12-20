import {
  attachOnboardingResponseMeta,
  onboardingClientMetaOnly,
} from './onboarding-api-response';
import type { SiteResetProgressStep } from './site-reset-progress';

export const SITE_RESET_STUCK_PUBLISHED_USER_MESSAGE =
  'This reset is already marked on our servers, but your live site is still published. Contact support so we can finish the reset.';

export function siteResetStuckPublishedDebugMessage(taskId: string): string {
  return `task ${taskId} alreadyApplied=true and site-config configured is still true (publish may not have run for this reset)`;
}

export function siteResetStuckPublishedStatusBody(taskId: string, removeProducts: boolean) {
  const debugMessage = siteResetStuckPublishedDebugMessage(taskId);
  return attachOnboardingResponseMeta(
    {
      phase: 'error' as const,
      taskId,
      message: SITE_RESET_STUCK_PUBLISHED_USER_MESSAGE,
      step: 'failed' as const,
      removeProducts,
    },
    {
      httpStatus: 200,
      code: 'reset_stuck_published',
      message: debugMessage,
    },
    new Error(debugMessage)
  );
}

export function siteResetFailedStatusBody(
  taskId: string,
  removeProducts: boolean,
  userMessage: string,
  step: SiteResetProgressStep,
  extras: {
    publishCommitSha?: string;
    executedSteps?: SiteResetProgressStep[];
  }
) {
  const base = {
    phase: 'error' as const,
    taskId,
    message: userMessage,
    step,
    removeProducts,
    publishCommitSha: extras.publishCommitSha,
    executedSteps: extras.executedSteps,
  };
  if (userMessage === SITE_RESET_STUCK_PUBLISHED_USER_MESSAGE) {
    return { ...siteResetStuckPublishedStatusBody(taskId, removeProducts), publishCommitSha: extras.publishCommitSha, executedSteps: extras.executedSteps };
  }
  return { ...base, ...onboardingClientMetaOnly() };
}