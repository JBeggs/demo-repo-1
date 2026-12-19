import { aboutContentForState, aboutMarkdown } from '@/lib/onboarding/about-content';
import { buildSiteConfig } from '@/lib/site-config';
import type { OnboardingState } from '@/lib/onboarding/types';
import {
  isGithubRepoConfigured,
  mockPublishFiles,
  publishFilesToMainRepo,
} from './github-single-repo';
import {
  serverCreateProduct,
  serverGetCompany,
  serverPatchCompany,
  serverUploadMedia,
} from './backend-server';
import type { PublishStep } from '@/lib/publish-types';
import { parseSiteConfig } from '@/lib/site-config-schema';
import { mergeSeoSettings } from '@/lib/site-config-commerce';
import { loadBakedSiteConfigFromDisk } from './load-site-config';
import { authenticateOnboardingOwner, ensureShopCategory } from './onboarding-auth';
import { ownerProductsForPublish } from '@/lib/onboarding/onboarding-products';
import { BackendApiError } from './backend-api-error';
import { brandAssetsForRepoCommit } from './brand-assets-repo';
import {
  buildNewsSettingsFromState,
  isNewsSite,
  newsSectionsFromState,
} from '@/lib/onboarding/onboarding-news';
import { AI_PLANS } from '@/config/ai-allowances';
import { serverEnsureNewsCategories } from './news-backend';
import { mockApiEnabled } from './mock-backend';
import { featureConsentWithSiteDefaults } from '@/lib/commerce/feature-consent';
import {
  commerceSettingsForBillingPlan,
  integrationsForBillingPlan,
} from '@/lib/commerce/plan-commerce';
import type { AiPlanId } from '@/config/ai-allowances';
import {
  paymentMerchantSetupTaskDescription,
  paymentPreferenceTaskTitle,
  requestOwnerAdminTask,
} from './admin-task-request';
import { buildPolicyPagesForConfig } from '@/lib/storefront/build-policy-pages';
import { billingPlanIdForLaunch } from '@/lib/onboarding/billing-plan-launch';
import { storefrontSettingsForPublish } from '@/lib/storefront/publish-storefront-copy';

function dataUrlToBuffer(dataUrl: string): { bytes: Buffer; mime: string; name: string } | null {
  const m = dataUrl.match(/^data:([^;]+);base64,(.+)$/);
  if (!m) return null;
  return {
    mime: m[1],
    bytes: Buffer.from(m[2], 'base64'),
    name: `upload.${m[1].split('/')[1] || 'png'}`,
  };
}

export async function provisionBackendFromOnboarding(state: OnboardingState): Promise<{
  accessToken: string;
  companyId: string;
  company: Awaited<ReturnType<typeof serverGetCompany>>;
  categoryId: string;
  productRefs: { id: string; slug: string }[];
}> {
  if (!state.companyName) {
    throw new BackendApiError({
      status: 400,
      code: 'registration_failed',
      userMessage: 'Company name is required before launch.',
    });
  }

  const auth = await authenticateOnboardingOwner(state);
  return provisionBackendAfterAuth(state, auth);
}

export type AfterLaunchProductPersist = (state: OnboardingState) => Promise<void>;

export async function provisionBackendAfterAuth(
  state: OnboardingState,
  auth: Awaited<ReturnType<typeof authenticateOnboardingOwner>>,
  hooks?: { afterEachProduct?: AfterLaunchProductPersist }
): Promise<{
  accessToken: string;
  companyId: string;
  company: Awaited<ReturnType<typeof serverGetCompany>>;
  categoryId: string;
  productRefs: { id: string; slug: string }[];
}> {
  const { accessToken, companyId } = auth;
  let company = auth.company;

  const patch: Record<string, unknown> = {
    name: state.companyName,
    description: state.description || state.whatYouSell,
    email: state.contactEmail || state.email,
    phone: state.contactPhone,
    brand_color: state.brandColor || '#2563EB',
    address_street: state.addressLine,
    address_country: 'ZA',
  };

  // Logo is committed to the site repo under public/images/brand/ at publish time.
  await serverPatchCompany(accessToken, companyId, patch);
  company = await serverGetCompany(accessToken, companyId);

  if (isNewsSite(state)) {
    const sections = newsSectionsFromState(state);
    await serverEnsureNewsCategories(accessToken, companyId, sections);
    await maybeRequestOnboardingAdminTasks(state, accessToken, companyId);
    return {
      accessToken,
      companyId,
      company,
      categoryId: '',
      productRefs: [],
    };
  }

  const categoryId = await ensureShopCategory(
    accessToken,
    companyId,
    state.categoryId,
    state.chatLanguage
  );
  const productRefs: { id: string; slug: string }[] = [...(state.productRefs || [])];
  const products = ownerProductsForPublish(state);

  if (productRefs.length < products.length) {
    const { billingPlanIdForOwnerCatalog } = await import('./product-limit-context');
    const { throwIfCannotAddProducts } = await import('@/lib/commerce/product-limits');
    const planId = await billingPlanIdForOwnerCatalog();
    const adding = products.length - productRefs.length;
    throwIfCannotAddProducts(planId, productRefs.length, adding);
    for (let i = productRefs.length; i < products.length; i += 1) {
      const draft = products[i];
      let imageUrl: string | undefined;
      if (draft.imageDataUrl?.startsWith('data:image')) {
        const parsed = dataUrlToBuffer(draft.imageDataUrl);
        if (parsed) {
          const media = await serverUploadMedia(
            accessToken,
            companyId,
            parsed.bytes,
            parsed.name,
            parsed.mime
          );
          imageUrl = media.file_url;
        }
      } else if (draft.imageDataUrl?.startsWith('http')) {
        imageUrl = draft.imageDataUrl.trim();
      }
      let productCategoryId = categoryId;
      const categoryLabel = draft.categoryName?.trim();
      if (categoryLabel) {
        const slug = categoryLabel
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/^-+|-+$/g, '');
        if (slug) {
          const { serverGetOrCreateCategoryBySlug } = await import('./backend-server');
          const cat = await serverGetOrCreateCategoryBySlug(
            accessToken,
            companyId,
            slug,
            categoryLabel
          );
          productCategoryId = cat.id;
        }
      }
      const productBody: Parameters<typeof serverCreateProduct>[2] = {
        name: draft.name,
        description: draft.description,
        price: draft.price,
        category: productCategoryId,
      };
      if (imageUrl) productBody.image = imageUrl;
      try {
        const created = await serverCreateProduct(accessToken, companyId, productBody);
        productRefs.push({ id: created.id, slug: created.slug });
        const progressState: OnboardingState = {
          ...state,
          productRefs: [...productRefs],
          categoryId,
          accessToken,
          backendCompanyId: companyId,
        };
        if (hooks?.afterEachProduct) {
          await hooks.afterEachProduct(progressState);
        }
      } catch (err) {
        throw new BackendApiError({
          status: err instanceof BackendApiError ? err.status : 502,
          code: err instanceof BackendApiError ? err.code : 'product_create_failed',
          userMessage:
            err instanceof BackendApiError
              ? err.userMessage
              : 'Could not create a product during launch.',
          data: { productRefs: [...productRefs] },
          upstream: err instanceof BackendApiError ? err.upstream : undefined,
        });
      }
    }
  }

  await maybeRequestOnboardingAdminTasks(state, accessToken, companyId);
  return { accessToken, companyId, company, categoryId, productRefs };
}

/** Owner admin tasks — not payment/Vercel setup (backend auto-creates those on registration). */
async function maybeRequestOnboardingAdminTasks(
  state: OnboardingState,
  accessToken: string,
  companyId: string
) {
  if (isNewsSite(state)) {
    await requestOwnerAdminTask({
      accessToken,
      companyId,
      kind: 'news_setup',
      title: `News publisher setup — ${AI_PLANS.news.label} plan`,
      metadata: {
        plan_id: 'news',
        price_zar_monthly: AI_PLANS.news.priceZar,
        monthly_ai_edits: AI_PLANS.news.monthlyEdits,
      },
    });
  }

  const domain = state.requestedCustomDomain?.trim();
  if (domain) {
    await requestOwnerAdminTask({
      accessToken,
      companyId,
      kind: 'custom_domain_dns',
      metadata: {
        domain,
        tld: state.customDomainTld,
        supplier_price_zar: state.customDomainSupplierPriceZar,
        markup: state.customDomainMarkup,
        price_zar: state.customDomainPriceZar,
      },
    });
  }

  const choice = state.paymentProviderChoice;
  if (choice && choice !== 'undecided') {
    await requestOwnerAdminTask({
      accessToken,
      companyId,
      kind: 'custom',
      title: paymentPreferenceTaskTitle(choice),
      description: paymentMerchantSetupTaskDescription(choice),
    });
  }
}

export async function commitSiteConfigToRepo(params: {
  state: OnboardingState;
  accessToken: string;
  companyId: string;
  company: Awaited<ReturnType<typeof serverGetCompany>>;
  categoryId: string;
  productRefs: { id: string; slug: string }[];
  preferredLanguage?: string;
  preferredLanguageLabel?: string;
}): Promise<{ configVersion: number; commitSha: string; steps: PublishStep[] }> {
  const steps: PublishStep[] = [
    { id: 'backend', label: 'Backend setup', state: 'done' },
    { id: 'commit', label: 'Commit site config', state: 'pending' },
    { id: 'merge', label: 'Merge to main', state: 'pending' },
    { id: 'deploy', label: 'Vercel deploy', state: 'pending' },
  ];

  const deployId = `deploy-${Date.now()}`;
  const existingConfig = await loadBakedSiteConfigFromDisk();
  // storefront auth, account pages, checkout, and owner redirects are app-wide (StorefrontFrame);
  // committing site-config.json only switches the tenant on — redeploy picks up new template code.
  const brandAssets = await brandAssetsForRepoCommit(params.state);
  const publicContactEmail = params.state.contactEmail?.trim() || undefined;
  const companyForSite = {
    ...params.company,
    email: publicContactEmail ?? '',
    logo_url: brandAssets.logoPublicPath || params.company.logo_url || '',
  };

  const newsSettings = buildNewsSettingsFromState(params.state);
  const billingPlanId: AiPlanId = billingPlanIdForLaunch(params.state);
  const policyNameContact = {
    name: params.state.companyName || params.company.name,
    contact: {
      email: publicContactEmail,
      phone: params.state.contactPhone || params.company.phone,
      addressLine: params.state.addressLine,
    },
  };
  const siteMode = isNewsSite(params.state) ? 'news' : 'commerce';
  const resolvedFeatureConsent = featureConsentWithSiteDefaults(params.state.featureConsent, {
    billingPlanId,
    siteMode,
  });
  const policyPages = buildPolicyPagesForConfig(resolvedFeatureConsent, policyNameContact);

  const siteIcons =
    brandAssets.faviconPublicPaths && brandAssets.logoPublicPath
      ? {
          faviconUrl: brandAssets.faviconPublicPaths.faviconUrl,
          iconUrl: brandAssets.faviconPublicPaths.iconUrl,
          appleTouchIconUrl: brandAssets.faviconPublicPaths.appleTouchIconUrl,
          icon192Url: brandAssets.faviconPublicPaths.icon192Url,
          icon512Url: brandAssets.faviconPublicPaths.icon512Url,
          manifestUrl: brandAssets.faviconPublicPaths.manifestUrl,
        }
      : existingConfig?.siteIcons;

  const commerce = commerceSettingsForBillingPlan(
    billingPlanId,
    existingConfig?.commerce,
    resolvedFeatureConsent,
    siteMode
  );
  const bannerPath = brandAssets.bannerPublicPath || existingConfig?.heroImageUrl;
  const pageHeroes =
    bannerPath && !isNewsSite(params.state)
      ? {
          ...existingConfig?.pageHeroes,
          home: {
            ...existingConfig?.pageHeroes?.home,
            imageUrl: bannerPath,
          },
        }
      : existingConfig?.pageHeroes;

  const config = buildSiteConfig({
    company: companyForSite,
    billingPlanId,
    siteMode: isNewsSite(params.state) ? 'news' : 'commerce',
    news: newsSettings,
    layout: params.state.layout || 'modern',
    headerVariant: params.state.headerVariant,
    footerVariant: params.state.footerVariant,
    brandColor: params.state.brandColor || params.company.brand_color || '#2563EB',
    secondaryColor: params.state.secondaryColor,
    heroImageUrl: bannerPath,
    pageContent: params.state.pageContent,
    pageHeroes,
    storefront: {
      ...existingConfig?.storefront,
      ...storefrontSettingsForPublish({
        companyName: params.state.companyName || params.company.name,
        commerce,
      }),
    },
    tagline: params.state.tagline,
    about: aboutContentForState(params.state),
    social: params.state.social,
    policyPages,
    productRefs: params.productRefs,
    categoryId: params.categoryId,
    contactAddressLine: params.state.addressLine,
    deployId,
    preferredLanguage: params.preferredLanguage || params.state.chatLanguage,
    preferredLanguageLabel: params.preferredLanguageLabel,
    featureConsent: resolvedFeatureConsent,
    commerce,
    seo: mergeSeoSettings({
      ...existingConfig?.seo,
      ...(brandAssets.bannerPublicPath ? { ogImageUrl: brandAssets.bannerPublicPath } : {}),
    }),
    analytics: existingConfig?.analytics,
    integrations: integrationsForBillingPlan(
      billingPlanId,
      {
        ...existingConfig?.integrations,
        ...(params.state.calcomBookingUrl?.trim()
          ? { calcomUrl: params.state.calcomBookingUrl.trim() }
          : {}),
      },
      resolvedFeatureConsent,
      siteMode
    ),
    siteIcons,
  });

  parseSiteConfig(config);
  const configJson = JSON.stringify(config, null, 2) + '\n';
  const aboutMd = aboutMarkdown(config.preferredLanguage, config.name, config.about || config.description);

  steps.find((s) => s.id === 'commit')!.state = 'running';
  let commitSha: string;
  try {
    if (mockApiEnabled()) {
      const { writeFile } = await import('node:fs/promises');
      const configPath = `${process.cwd()}/site-config.json`;
      await writeFile(configPath, configJson, 'utf8');
      const published = await mockPublishFiles();
      commitSha = published.commitSha;
      steps.find((s) => s.id === 'commit')!.state = 'done';
      steps.find((s) => s.id === 'merge')!.state = 'done';
      steps.find((s) => s.id === 'deploy')!.state = 'done';
    } else if (!isGithubRepoConfigured()) {
      steps.find((s) => s.id === 'commit')!.state = 'error';
      steps.find((s) => s.id === 'commit')!.detail = 'GitHub publish is not configured on this server';
      await requestOwnerAdminTask({
        accessToken: params.accessToken,
        companyId: params.companyId,
        kind: 'custom',
        title: 'Enable GitHub publish for site-builder',
        description:
          'Launch failed because GITHUB_TOKEN and/or GITHUB_REPO are missing on the site-builder deployment. ' +
          'Configure them so site-config.json can be committed to main and Vercel can deploy.',
        metadata: { companyName: params.state.companyName },
      });
      throw new BackendApiError({
        status: 503,
        code: 'github_publish_not_configured',
        userMessage:
          'Your account and shop setup completed, but this server cannot publish your site to GitHub yet. ' +
          'We opened a task for our team — you will get a live site once publishing is enabled on this environment.',
      });
    } else {
      const published = await publishFilesToMainRepo({
        message: `chore: publish site for ${config.name}`,
        files: [
          { path: 'site-config.json', content: configJson },
          { path: 'content/about.md', content: aboutMd },
          ...brandAssets.files,
        ],
      });
      commitSha = published.commitSha;
      steps.find((s) => s.id === 'commit')!.state = 'done';
      steps.find((s) => s.id === 'merge')!.state = 'done';
      steps.find((s) => s.id === 'deploy')!.state = 'running';
      steps.find((s) => s.id === 'deploy')!.state = 'done';
    }
  } catch (err) {
    const step = steps.find((s) => s.id === 'commit')!;
    step.state = 'error';
    step.detail = err instanceof Error ? err.message : 'GitHub commit failed';
    throw err;
  }

  return { configVersion: config.version, commitSha, steps };
}