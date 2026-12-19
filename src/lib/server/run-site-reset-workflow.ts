import {
  loadBakedSiteConfigFromDisk,
  readRawSiteConfigJson,
} from './load-site-config';
import { clearOnboardingDraft } from './onboarding-draft-store';
import { mockApiEnabled, mockBackend } from './mock-backend';
import { serverDeleteProduct, serverListProducts } from './backend-server';
import { saveOwnerOverlayToBackend } from './backend-site-settings';
import { markSiteResetApplied, type SiteResetTask } from './site-reset-tasks';
import { SiteResetExecutionError } from './site-reset-execution-error';
import {
  clearSiteResetProgress,
  readSiteResetProgress,
  setSiteResetProgressStep,
  type SiteResetProgressStep,
} from './site-reset-progress';
import { publishSiteResetConfigToRepository } from './site-reset-publish';
import {
  SITE_RESET_STUCK_PUBLISHED_USER_MESSAGE,
  siteResetStuckPublishedDebugMessage,
} from './site-reset-stuck-published';

const LOG_PREFIX = '[site-reset]';

function logInfo(message: string, context?: Record<string, unknown>): void {
  if (context) {
    console.info(`${LOG_PREFIX} ${message}`, context);
  } else {
    console.info(`${LOG_PREFIX} ${message}`);
  }
}

function logError(message: string, context?: Record<string, unknown>): void {
  if (context) {
    console.error(`${LOG_PREFIX} ${message}`, context);
  } else {
    console.error(`${LOG_PREFIX} ${message}`);
  }
}

async function isSitePublishedOnDisk(): Promise<boolean> {
  const raw = await readRawSiteConfigJson();
  return raw?.configured === true;
}

async function failSiteReset(
  companyId: string,
  taskId: string,
  removeProducts: boolean,
  userMessage: string,
  debugMessage?: string
): Promise<never> {
  logError('workflow failed', { companyId, taskId, userMessage, debugMessage });
  await setSiteResetProgressStep(companyId, {
    taskId,
    step: 'failed',
    removeProducts,
    error: userMessage,
  });
  throw new SiteResetExecutionError(userMessage, debugMessage);
}

function appendExecuted(
  executed: SiteResetProgressStep[],
  step: SiteResetProgressStep
): SiteResetProgressStep[] {
  if (executed.includes(step)) return executed;
  return [...executed, step];
}

export async function runSiteResetWorkflow(params: {
  accessToken: string;
  companyId: string;
  task: SiteResetTask;
}): Promise<'waiting_vercel' | 'complete'> {
  const requestedTask = params.task;
  const taskId = requestedTask.id;
  const removeProducts = Boolean(requestedTask.metadata.remove_products);

  const staleProgress = await readSiteResetProgress(params.companyId);
  if (staleProgress && staleProgress.taskId !== taskId) {
    logInfo('clearing progress for a different reset task', {
      companyId: params.companyId,
      previousTaskId: staleProgress.taskId,
      taskId,
    });
    await clearSiteResetProgress(params.companyId);
  }

  let executed: SiteResetProgressStep[] = [];

  logInfo('starting workflow', { companyId: params.companyId, taskId, removeProducts });

  await setSiteResetProgressStep(params.companyId, {
    taskId,
    step: 'claiming',
    removeProducts,
    executedSteps: executed,
  });

  const claimRaw = await markSiteResetApplied(params.accessToken, params.companyId, taskId);
  if (!claimRaw.ok) {
    return await failSiteReset(params.companyId, taskId, removeProducts, claimRaw.error);
  }
  const claim = claimRaw;

  logInfo('claim result', {
    companyId: params.companyId,
    taskId,
    claimedTaskId: claim.task.id,
    alreadyApplied: claim.alreadyApplied,
  });

  if (claim.task.id !== taskId) {
    await failSiteReset(
      params.companyId,
      taskId,
      removeProducts,
      'This reset could not be matched to your approved request. Contact support.',
      `claim returned task ${claim.task.id}, expected ${taskId}`
    );
  }

  executed = appendExecuted(executed, 'claiming');

  const siteStillPublished = await isSitePublishedOnDisk();
  const progress = await readSiteResetProgress(params.companyId);
  const hasPublishForThisTask =
    progress?.taskId === taskId && Boolean(progress.publishCommitSha?.trim());

  if (claim.alreadyApplied) {
    if (siteStillPublished) {
      await failSiteReset(
        params.companyId,
        taskId,
        removeProducts,
        SITE_RESET_STUCK_PUBLISHED_USER_MESSAGE,
        siteResetStuckPublishedDebugMessage(taskId)
      );
    }
    logInfo('already applied and site is unconfigured — no side effects needed', {
      companyId: params.companyId,
      taskId,
    });
    await setSiteResetProgressStep(params.companyId, {
      taskId,
      step: 'complete',
      removeProducts,
      executedSteps: executed,
      publishCommitSha: hasPublishForThisTask ? progress!.publishCommitSha : undefined,
    });
    return 'complete';
  }

  if (
    hasPublishForThisTask &&
    progress &&
    (progress.step === 'waiting_vercel' || progress.step === 'publishing')
  ) {
    logInfo('resuming after successful publish', {
      companyId: params.companyId,
      taskId,
      publishCommitSha: progress.publishCommitSha,
    });
    await setSiteResetProgressStep(params.companyId, {
      taskId,
      step: siteStillPublished ? 'waiting_vercel' : 'complete',
      removeProducts,
      executedSteps: progress.executedSteps ?? executed,
      publishCommitSha: progress.publishCommitSha,
      waitingVercelSince: progress.waitingVercelSince ?? Date.now(),
    });
    return siteStillPublished ? 'waiting_vercel' : 'complete';
  }

  const config = await loadBakedSiteConfigFromDisk();
  if (!config) {
    await failSiteReset(
      params.companyId,
      taskId,
      removeProducts,
      'Your site configuration is missing on the server, so the reset cannot run. Contact support.'
    );
  }

  if (removeProducts) {
    logInfo('removing products', { companyId: params.companyId, taskId });
    await setSiteResetProgressStep(params.companyId, {
      taskId,
      step: 'removing_products',
      removeProducts,
      executedSteps: executed,
    });
    const products = await serverListProducts(params.accessToken, params.companyId);
    for (const p of products) {
      await serverDeleteProduct(params.accessToken, params.companyId, p.id);
    }
    if (mockApiEnabled()) {
      mockBackend.clearAllProducts();
    }
    executed = appendExecuted(executed, 'removing_products');
    logInfo('products removed', { companyId: params.companyId, taskId, count: products.length });
  }

  logInfo('clearing onboarding setup', { companyId: params.companyId, taskId });
  await setSiteResetProgressStep(params.companyId, {
    taskId,
    step: 'clearing_setup',
    removeProducts,
    executedSteps: executed,
  });
  await clearOnboardingDraft('');
  executed = appendExecuted(executed, 'clearing_setup');

  const stub = {
    version: 1,
    configured: false,
    companyId: config!.companyId,
    companySlug: config!.companySlug,
    billingPlanId: config!.billingPlanId ?? 'free',
    name: config!.name,
    layout: config!.layout,
    brandColor: config!.brandColor,
    logoUrl: config!.logoUrl,
    description: config!.description,
    productRefs: [],
  };
  const configJson = JSON.stringify(stub, null, 2) + '\n';

  logInfo('publishing reset config', { companyId: params.companyId, taskId });
  await setSiteResetProgressStep(params.companyId, {
    taskId,
    step: 'publishing',
    removeProducts,
    executedSteps: executed,
  });

    let publishResult: Awaited<ReturnType<typeof publishSiteResetConfigToRepository>>;
    try {
      publishResult = await publishSiteResetConfigToRepository(configJson);
    } catch (err) {
    if (err instanceof SiteResetExecutionError) {
      logError('publish failed', {
        companyId: params.companyId,
        taskId,
        userMessage: err.userMessage,
        debugMessage: err.debugMessage,
      });
      await setSiteResetProgressStep(params.companyId, {
        taskId,
        step: 'failed',
        removeProducts,
        executedSteps: executed,
        error: err.userMessage,
      });
      throw err;
    }
    const debug = err instanceof Error ? err.message : String(err);
    return await failSiteReset(
      params.companyId,
      taskId,
      removeProducts,
      'Publishing the reset failed. Try again in a few minutes.',
      debug
    );
  }

  executed = appendExecuted(executed, 'publishing');
  logInfo('publish succeeded', {
    companyId: params.companyId,
    taskId,
    publishCommitSha: publishResult.mergedSha,
  });

  await saveOwnerOverlayToBackend({
    accessToken: params.accessToken,
    companyId: params.companyId,
    overlay: {},
  });

  await setSiteResetProgressStep(params.companyId, {
    taskId,
    step: 'waiting_vercel',
    removeProducts,
    executedSteps: executed,
    publishCommitSha: publishResult.mergedSha,
    waitingVercelSince: Date.now(),
  });

  const stillPublished = await isSitePublishedOnDisk();
  if (!stillPublished) {
    logInfo('site already unconfigured on disk — complete', { companyId: params.companyId, taskId });
    executed = appendExecuted(executed, 'waiting_vercel');
    await setSiteResetProgressStep(params.companyId, {
      taskId,
      step: 'complete',
      removeProducts,
      executedSteps: executed,
      publishCommitSha: publishResult.mergedSha,
    });
    return 'complete';
  }

  logInfo('waiting for Vercel deploy', {
    companyId: params.companyId,
    taskId,
    publishCommitSha: publishResult.mergedSha,
  });
  return 'waiting_vercel';
}