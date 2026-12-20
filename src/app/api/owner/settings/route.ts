import { NextResponse } from 'next/server';
import type { AiPlanId } from '@/config/ai-allowances';
import {
  applyFeatureConsentToConfigFields,
  featureConsentWithSiteDefaults,
} from '@/lib/commerce/feature-consent';
import { commerceSettingsForBillingPlan } from '@/lib/commerce/plan-commerce';
import { providersNeedingMerchantSetup } from '@/lib/commerce/payment-provider-credentials';
import {
  finishPaymentProviderTaskTitle,
  paymentMerchantSetupTaskDescription,
  requestOwnerAdminTask,
} from '@/lib/server/admin-task-request';
import {
  loadOwnerOverlayFromBackend,
  ownerOverlayRouteError,
  saveOwnerOverlayToBackend,
} from '@/lib/server/backend-site-settings';
import { loadBakedSiteConfigFromDisk, loadSiteConfigFromDisk } from '@/lib/server/load-site-config';
import { tryMockOwnerContext } from '@/lib/server/publish-auth';
import { ownerRouteErrorResponse } from '@/lib/server/owner-route-response';
import type { SiteConfigOwnerOverlay } from '@/lib/site-config-owner-overlay';
import { isValidGa4MeasurementId } from '@/lib/analytics/ga-measurement-id';
import {
  mergeAnalyticsSettings,
  mergeCommerceSettings,
  mergeIntegrationsSettings,
  mergeSeoSettings,
  isLegacyNewsletterProvider,
  newsletterProviderSchema,
} from '@/lib/site-config-commerce';

export async function GET() {
  const config = await loadSiteConfigFromDisk();
  if (!config) {
    return NextResponse.json({ error: 'Config not found' }, { status: 404 });
  }
  const billingPlanId = (config.billingPlanId || 'free') as AiPlanId;
  return NextResponse.json({
    commerce: config.commerce,
    seo: config.seo,
    analytics: config.analytics,
    integrations: config.integrations,
    featureConsent: featureConsentWithSiteDefaults(config.featureConsent, {
      billingPlanId,
      siteMode: config.siteMode,
    }),
    billingPlanId: config.billingPlanId,
    siteMode: config.siteMode ?? 'commerce',
    version: config.version,
  });
}

export async function PATCH(request: Request) {
  const auth = request.headers.get('authorization');
  if (!auth) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  let body: {
    commerce?: Record<string, unknown>;
    seo?: Record<string, unknown>;
    analytics?: Record<string, unknown>;
    integrations?: Record<string, unknown>;
    featureConsent?: Record<string, boolean | undefined>;
  };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 });
  }

  try {
    const baked = await loadBakedSiteConfigFromDisk();
    if (!baked) {
      return NextResponse.json({ error: 'Config not found' }, { status: 404 });
    }

    if (
      body.analytics &&
      !isValidGa4MeasurementId(
        (body.analytics as { googleAnalyticsMeasurementId?: string }).googleAnalyticsMeasurementId
      )
    ) {
      return NextResponse.json(
        { error: 'Google Analytics ID must look like G-XXXXXXXXXX.' },
        { status: 400 }
      );
    }

    const requestedProvider = body.integrations?.newsletterProvider;
    if (requestedProvider !== undefined) {
      const parsedProvider = newsletterProviderSchema.safeParse(requestedProvider);
      if (!parsedProvider.success) {
        const message = isLegacyNewsletterProvider(requestedProvider)
          ? 'Brevo and Mailchimp are no longer supported. Choose "Disabled" or "3pillars backend" for the newsletter.'
          : parsedProvider.error.issues[0].message;
        return NextResponse.json({ error: message }, { status: 400 });
      }
    }

    const companyIdHeader = request.headers.get('x-company-id');
    const mock = await tryMockOwnerContext(request);
    const accessToken =
      mock?.accessToken ||
      (auth.startsWith('Bearer ') ? auth.slice('Bearer '.length).trim() : '');
    const companyId = mock?.companyId || companyIdHeader;
    if (!companyId || !accessToken) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    if (companyId !== baked.companyId) {
      return NextResponse.json({ error: 'Company mismatch' }, { status: 403 });
    }

    const planId = (baked.billingPlanId || 'free') as AiPlanId;
    const previousOverlay = (await loadOwnerOverlayFromBackend(companyId, accessToken)) || {};

    const overlay: SiteConfigOwnerOverlay = { ...previousOverlay };

    if (body.featureConsent) {
      const applied = applyFeatureConsentToConfigFields(planId, body.featureConsent, {
        siteMode: baked.siteMode === 'news' ? 'news' : 'commerce',
        commerce: mergeCommerceSettings({
          ...baked.commerce,
          ...previousOverlay.commerce,
          ...(body.commerce as object),
        }),
        integrations: mergeIntegrationsSettings({
          ...baked.integrations,
          ...previousOverlay.integrations,
          ...(body.integrations as object),
        }),
      });
      overlay.featureConsent = applied.featureConsent;
      overlay.commerce = applied.commerce;
      overlay.integrations = applied.integrations;
    }
    if (body.commerce) {
      overlay.commerce = mergeCommerceSettings({
        ...baked.commerce,
        ...overlay.commerce,
        ...body.commerce,
      });
    }
    if (body.seo) {
      overlay.seo = mergeSeoSettings({ ...baked.seo, ...overlay.seo, ...body.seo });
    }
    if (body.analytics) {
      overlay.analytics = mergeAnalyticsSettings({
        ...baked.analytics,
        ...overlay.analytics,
        ...body.analytics,
      });
    }
    if (body.integrations && !body.featureConsent) {
      overlay.integrations = mergeIntegrationsSettings({
        ...baked.integrations,
        ...overlay.integrations,
        ...body.integrations,
      });
    }

    const { version } = await saveOwnerOverlayToBackend({
      accessToken,
      companyId,
      overlay,
    });

    const commerce = commerceSettingsForBillingPlan(
      planId,
      overlay.commerce ?? baked.commerce,
      overlay.featureConsent ?? baked.featureConsent,
      baked.siteMode
    );
    const pending = providersNeedingMerchantSetup(
      commerce.paymentProviders,
      commerce.onlineCheckoutEnabled
    );
    for (const provider of pending) {
      await requestOwnerAdminTask({
        accessToken,
        companyId,
        kind: 'custom',
        title: finishPaymentProviderTaskTitle(provider),
        description: paymentMerchantSetupTaskDescription(provider),
      });
    }

    return NextResponse.json({ ok: true, version });
  } catch (e) {
    const { error, status } = ownerOverlayRouteError(e);
    return ownerRouteErrorResponse(e, {
      status,
      code: 'owner_settings_save_failed',
      userMessage: error,
    });
  }
}