import { loadBakedSiteConfigFromDisk } from './load-site-config';
import { clearOnboardingDraft } from './onboarding-draft-store';
import { mockApiEnabled, mockBackend } from './mock-backend';
import { serverDeleteProduct, serverListProducts } from './backend-server';
import { saveOwnerOverlayToBackend } from './backend-site-settings';
import type { SiteResetTask } from './site-reset-tasks';
import { mockMarkSiteResetApplied } from './site-reset-tasks';
import { SiteResetExecutionError } from './site-reset-execution-error';
import { publishSiteResetConfigToRepository } from './site-reset-publish';

/**
 * Legacy entry — paid reset uses {@link runSiteResetWorkflow} with progress UI.
 * Throws on missing config or publish failure (no silent `skipped`).
 */
export async function executeApprovedSiteReset(params: {
  accessToken: string;
  companyId: string;
  task: SiteResetTask;
}): Promise<'executed' | 'already_done'> {
  if (params.task.metadata.reset_applied) {
    return 'already_done';
  }

  const config = await loadBakedSiteConfigFromDisk();
  if (!config) {
    throw new SiteResetExecutionError(
      'Your site configuration is missing on the server, so the reset cannot run. Contact support.'
    );
  }

  const stub = {
    version: 1,
    configured: false,
    companyId: config.companyId,
    companySlug: config.companySlug,
    billingPlanId: config.billingPlanId ?? 'free',
    name: config.name,
    layout: config.layout,
    brandColor: config.brandColor,
    logoUrl: config.logoUrl,
    description: config.description,
    productRefs: [],
  };
  const configJson = JSON.stringify(stub, null, 2) + '\n';
  await clearOnboardingDraft('');

  if (params.task.metadata.remove_products) {
    const products = await serverListProducts(params.accessToken, params.companyId);
    for (const p of products) {
      await serverDeleteProduct(params.accessToken, params.companyId, p.id);
    }
    if (mockApiEnabled()) {
      mockBackend.clearAllProducts();
    }
  }

  await publishSiteResetConfigToRepository(configJson);

  await saveOwnerOverlayToBackend({
    accessToken: params.accessToken,
    companyId: params.companyId,
    overlay: {},
  });

  if (mockApiEnabled()) {
    mockMarkSiteResetApplied(params.task.id);
  }

  return 'executed';
}