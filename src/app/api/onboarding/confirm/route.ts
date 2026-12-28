import { aboutContentForState } from '@/lib/onboarding/about-content';
import { NextResponse } from 'next/server';
import type { OnboardingState } from '@/lib/onboarding/types';
import { ownerProductsForPublish } from '@/lib/onboarding/onboarding-products';
import { assertCanMutateSite } from '@/lib/server/onboarding-guard';
import { PublishAuthError } from '@/lib/server/publish-auth';
import {
  commitSiteConfigToRepo,
  provisionBackendAfterAuth,
} from '@/lib/server/site-publish';
import { authenticateOnboardingOwner } from '@/lib/server/onboarding-auth';
import { readSocialSessionFromStore } from '@/lib/server/social-auth-cookies';
import { backendApiErrorToOnboardingDebug } from '@/lib/server/backend-api-error';
import { parseSiteConfig } from '@/lib/site-config-schema';
import { buildSiteConfig } from '@/lib/site-config';
import {
  serverCreateCategory,
  serverCreateProduct,
  serverGetCompany,
  serverPatchCompany,
} from '@/lib/server/backend-server';
import { BackendApiError } from '@/lib/server/backend-api-error';
import { languageLabel } from '@/lib/i18n/onboarding-languages';
import {
  clearOnboardingDraft,
  loadOnboardingDraftFromDisk,
  saveOnboardingDraft,
} from '@/lib/server/onboarding-draft-store';
import { mergeOnboardingStateForConfirm } from '@/lib/onboarding/onboarding-launch-confirm-state';
import { ProductLimitError } from '@/lib/commerce/product-limits';
import { isFeatureConsentPhaseComplete } from '@/lib/commerce/feature-consent';
import { WRONG_ACCOUNT_LAUNCH_CODE } from '@/lib/server/onboarding-launch-mode';
import { attachOnboardingResponseMeta } from '@/lib/server/onboarding-api-response';
import { getOrCreateOnboardingAiToken } from '@/lib/server/ai-usage-guard';
import {
  analyzeProductImageMerge,
  buildOnboardingLaunchDiagnostics,
  formatLaunchDiagnosticsForHumans,
  launchAuthenticationFailureReason,
  logOnboardingLaunchDiagnostics,
} from '@/lib/onboarding/onboarding-launch-diagnostics';

export const maxDuration = 300;

function authErrorResponse(
  err: BackendApiError,
  state: OnboardingState,
  launchDiagnostics?: ReturnType<typeof buildOnboardingLaunchDiagnostics>
) {
  const hasAuthenticatedSession = Boolean(state.accessToken && state.backendCompanyId);
  const resume =
    hasAuthenticatedSession ||
    err.code === 'pending_approval' ||
    err.code === 'email_already_registered' ||
    err.code === 'email_registered_wrong_password';

  const status = err.status >= 400 && err.status < 600 ? err.status : 400;
  return NextResponse.json(
    attachOnboardingResponseMeta(
      {
        success: false,
        error: err.userMessage,
        code: err.code,
        resume,
        state: resume ? state : undefined,
      },
      {
        ...backendApiErrorToOnboardingDebug(err, 'account_setup'),
        launchDiagnostics,
        message: launchDiagnostics
          ? formatLaunchDiagnosticsForHumans(launchDiagnostics)
          : undefined,
      },
      err
    ),
    { status }
  );
}

function mergeLaunchResumeState(
  err: unknown,
  state: OnboardingState
): OnboardingState {
  if (err instanceof BackendApiError && err.data && typeof err.data === 'object') {
    const refs = (err.data as { productRefs?: { id: string; slug: string }[] }).productRefs;
    if (refs?.length) {
      return { ...state, productRefs: refs };
    }
  }
  return state;
}

function launchStepErrorResponse(err: unknown, state: OnboardingState, step: string) {
  state = mergeLaunchResumeState(err, state);
  if (err instanceof BackendApiError) {
    return authErrorResponse(err, state);
  }
  const hasAuthenticatedSession = Boolean(state.accessToken && state.backendCompanyId);
  const friendly =
    err instanceof Error ? err.message : 'Launch failed. Please try again.';
  console.error('[onboarding/confirm]', step, err);
  return NextResponse.json(
    attachOnboardingResponseMeta(
      {
        success: false,
        error: 'Launch failed. Please try again.',
        code: 'launch_failed',
        resume: hasAuthenticatedSession,
        state: hasAuthenticatedSession ? state : undefined,
      },
      { httpStatus: 502, code: 'launch_failed', step },
      err
    ),
    { status: 502 }
  );
}

function unexpectedErrorResponse(err: unknown, step?: string) {
  const friendly =
    err instanceof BackendApiError ? err.userMessage : 'Launch failed. Please try again.';
  const debugMessage =
    err instanceof BackendApiError
      ? err.userMessage
      : err instanceof Error
        ? err.message
        : 'Launch failed';
  const status = err instanceof BackendApiError ? err.status : 502;
  console.error('[onboarding/confirm]', step || 'launch', err);
  const code = err instanceof BackendApiError ? err.code : 'launch_failed';
  const httpStatus = status >= 500 ? 502 : status;
  return NextResponse.json(
    attachOnboardingResponseMeta(
      {
        success: false,
        error: friendly,
        code,
      },
      { httpStatus, code, step },
      err
    ),
    { status: httpStatus }
  );
}

export async function POST(request: Request) {
  let state: OnboardingState | undefined;
  try {
    await assertCanMutateSite(request);
    const body = (await request.json()) as {
      state: OnboardingState;
      accessToken?: string;
      companyId?: string;
    };
    if (!body.state?.companyName) {
      return NextResponse.json(
        attachOnboardingResponseMeta(
          {
            success: false,
            error: 'Incomplete onboarding state',
            code: 'validation_error',
          },
          {
            httpStatus: 400,
            code: 'validation_error',
            message: 'Missing company name in onboarding state',
          }
        ),
        { status: 400 }
      );
    }
    if (
      isFeatureConsentPhaseComplete(body.state) &&
      !body.state.answerReview?.completed
    ) {
      return NextResponse.json(
        attachOnboardingResponseMeta(
          {
            success: false,
            error: 'Complete “Check my answers” before launch.',
            code: 'answer_review_required',
          },
          {
            httpStatus: 400,
            code: 'answer_review_required',
            message: 'Answer review not completed',
          }
        ),
        { status: 400 }
      );
    }

    const sessionToken = await getOrCreateOnboardingAiToken();
    const draft = await loadOnboardingDraftFromDisk(sessionToken);
    const requestBodyState = {
      ...body.state,
      accessToken: body.accessToken || body.state.accessToken,
      backendCompanyId: body.companyId || body.state.backendCompanyId,
    };
    state = mergeOnboardingStateForConfirm(requestBodyState, draft?.state);

    const productImageMerge = analyzeProductImageMerge(requestBodyState, state.products);
    let launchDiagnostics = buildOnboardingLaunchDiagnostics({
      step: 'account_setup',
      requestBody: requestBodyState,
      serverDraft: draft?.state,
      merged: state,
      productImageMerge,
    });
    logOnboardingLaunchDiagnostics(launchDiagnostics);

    const socialSession = await readSocialSessionFromStore();
    let owner;
    try {
      owner = await authenticateOnboardingOwner(state, {
        socialProofToken: socialSession?.social_proof_token,
      });
    } catch (authErr) {
      if (
        authErr instanceof BackendApiError &&
        (authErr.code === 'authentication_required' || authErr.code === 'social_proof_expired')
      ) {
        launchDiagnostics = {
          ...launchDiagnostics,
          failureReason: launchAuthenticationFailureReason(launchDiagnostics),
        };
        logOnboardingLaunchDiagnostics(launchDiagnostics);
        return authErrorResponse(authErr, state, launchDiagnostics);
      }
      throw authErr;
    }
    state = {
      ...state,
      accessToken: owner.accessToken,
      backendCompanyId: owner.companyId,
    };

    let provisioned;
    try {
      provisioned = await provisionBackendAfterAuth(state, owner, {
        afterEachProduct: async (progressState) => {
          await saveOnboardingDraft({
            sessionToken,
            state: progressState,
            messages: draft?.messages ?? [],
            screen: 'review',
            accessToken: progressState.accessToken,
            companyId: progressState.backendCompanyId,
          });
        },
      });
    } catch (provisionErr) {
      return launchStepErrorResponse(provisionErr, state, 'provision');
    }

    state = {
      ...state,
      accessToken: provisioned.accessToken,
      backendCompanyId: provisioned.companyId,
      categoryId: provisioned.categoryId,
      productRefs: provisioned.productRefs,
    };

    let publish;
    try {
      publish = await commitSiteConfigToRepo({
        state,
        ...provisioned,
        preferredLanguage: state.chatLanguage,
        preferredLanguageLabel: languageLabel(state.chatLanguage || 'en'),
      });
    } catch (publishErr) {
      return launchStepErrorResponse(publishErr, state, 'publish');
    }

    await clearOnboardingDraft(sessionToken);

    logOnboardingLaunchDiagnostics({
      ...launchDiagnostics,
      step: 'launch_complete',
    });

    return NextResponse.json(
      attachOnboardingResponseMeta({
        success: true,
        configVersion: publish.configVersion,
        commitSha: publish.commitSha,
        steps: publish.steps,
        tokens: { access: provisioned.accessToken },
        companyId: provisioned.companyId,
        launchEmailVerificationReminder: Boolean(owner.emailVerificationPending),
        state,
      })
    );
  } catch (err) {
    if (err instanceof ProductLimitError) {
      return NextResponse.json(
        attachOnboardingResponseMeta(
          {
            success: false,
            error: err.message,
            code: err.code,
            snapshot: err.block.snapshot,
            upgradePlanId: err.block.upgradePlanId,
            upgradeLimit: err.block.upgradeLimit,
          },
          { httpStatus: err.status, code: err.code, message: err.message }
        ),
        { status: err.status }
      );
    }
    if (err instanceof PublishAuthError) {
      return NextResponse.json(
        attachOnboardingResponseMeta(
          { success: false, error: err.message },
          { httpStatus: err.status, code: 'publish_auth', message: err.message }
        ),
        { status: err.status }
      );
    }
    if (err instanceof BackendApiError) {
      return authErrorResponse(err, state || ({} as OnboardingState));
    }
    return unexpectedErrorResponse(err, 'provision');
  }
}

function wrongAccountLaunchResponse() {
  const error =
    "You're signed in as a different account. Sign out to launch this site as its owner.";
  return NextResponse.json(
    attachOnboardingResponseMeta(
      {
        success: false,
        error,
        code: WRONG_ACCOUNT_LAUNCH_CODE,
      },
      { httpStatus: 403, code: WRONG_ACCOUNT_LAUNCH_CODE, message: error }
    ),
    { status: 403 }
  );
}

/** Owner re-publish after edits */
export async function PATCH(request: Request) {
  try {
    const guard = await assertCanMutateSite(request);
    if (guard.isFirstSetup) {
      return POST(request);
    }
    const { owner } = guard;
    if (!owner) {
      return wrongAccountLaunchResponse();
    }
    const body = (await request.json()) as { state: OnboardingState };
    const company = await serverGetCompany(owner.accessToken, owner.companyId);
    await serverPatchCompany(owner.accessToken, owner.companyId, {
      name: body.state.companyName,
      description: body.state.description,
      email: body.state.contactEmail,
      phone: body.state.contactPhone,
      brand_color: body.state.brandColor,
      address_street: body.state.addressLine,
    });

    const { defaultShopCategoryName } = await import('@/lib/onboarding/onboarding-page-content');
    const categoryName = defaultShopCategoryName(body.state.chatLanguage);
    const category = await serverCreateCategory(
      owner.accessToken,
      owner.companyId,
      categoryName
    );
    const productRefs: { id: string; slug: string }[] = [];
    const publishProducts = ownerProductsForPublish(body.state);
    if (publishProducts.length > 0) {
      const { billingPlanIdForOwnerCatalog, ownerProductCount } = await import(
        '@/lib/server/product-limit-context'
      );
      const { throwIfCannotAddProducts } = await import('@/lib/commerce/product-limits');
      const planId = await billingPlanIdForOwnerCatalog();
      const count = await ownerProductCount(owner.accessToken, owner.companyId);
      throwIfCannotAddProducts(planId, count, publishProducts.length);
    }
    for (const p of publishProducts) {
      const productBody: Parameters<typeof serverCreateProduct>[2] = {
        name: p.name,
        description: p.description,
        price: p.price,
        category: category.id,
      };
      const logo = company.logo_url?.trim();
      if (logo) productBody.image = logo;
      const created = await serverCreateProduct(
        owner.accessToken,
        owner.companyId,
        productBody
      );
      productRefs.push({ id: created.id, slug: created.slug });
    }

    const config = buildSiteConfig({
      company,
      layout: body.state.layout || 'modern',
      brandColor: body.state.brandColor || '#2563EB',
      secondaryColor: body.state.secondaryColor,
      about: aboutContentForState(body.state),
      social: body.state.social,
      productRefs,
      categoryId: category.id,
    });
    parseSiteConfig(config);

    const publish = await commitSiteConfigToRepo({
      state: body.state,
      accessToken: owner.accessToken,
      companyId: owner.companyId,
      company,
      categoryId: category.id,
      productRefs,
    });
    return NextResponse.json(attachOnboardingResponseMeta({ success: true, ...publish }));
  } catch (err) {
    if (err instanceof ProductLimitError) {
      return NextResponse.json(
        attachOnboardingResponseMeta(
          {
            success: false,
            error: err.message,
            code: err.code,
            snapshot: err.block.snapshot,
            upgradePlanId: err.block.upgradePlanId,
            upgradeLimit: err.block.upgradeLimit,
          },
          { httpStatus: err.status, code: err.code, message: err.message }
        ),
        { status: err.status }
      );
    }
    if (err instanceof PublishAuthError) {
      if (err.status === 403 || err.status === 401) {
        return wrongAccountLaunchResponse();
      }
      return NextResponse.json(
        attachOnboardingResponseMeta(
          { success: false, error: err.message },
          { httpStatus: err.status, code: 'publish_auth', message: err.message }
        ),
        { status: err.status }
      );
    }
    if (err instanceof BackendApiError) {
      return authErrorResponse(err, ({} as OnboardingState));
    }
    return unexpectedErrorResponse(err, 'owner-republish');
  }
}