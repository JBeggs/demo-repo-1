import type { OnboardingState } from '@/lib/onboarding/types';
import {
  serverCheckRegistrationEmail,
  serverCreateCategory,
  serverGetCompany,
  serverLaunchTenantCompany,
  serverListCategories,
  serverLogin,
  serverRegister,
  serverSocialLogin,
  serverSocialRegister,
  siteBuilderRegistrationConfigured,
} from './backend-server';
import { BackendApiError } from './backend-api-error';
import { emailRegisteredWrongPasswordMessage } from './onboarding-messages';

export type AuthenticatedOwner = {
  accessToken: string;
  refreshToken?: string;
  companyId: string;
  company: Awaited<ReturnType<typeof serverGetCompany>>;
  resumed: boolean;
  emailVerificationPending?: boolean;
};

const LAUNCH_STEP = 'account_setup';

function throwEmailRegisteredWrongPassword(
  email: string,
  params: { data?: unknown; upstream?: BackendApiError['upstream']; status?: number }
): never {
  throw new BackendApiError({
    status: params.status ?? 401,
    code: 'email_registered_wrong_password',
    userMessage: emailRegisteredWrongPasswordMessage(email),
    data: params.data,
    upstream: params.upstream,
    launchStep: LAUNCH_STEP,
  });
}

function throwSiteBuilderProvisionMisconfigured(data?: unknown): never {
  throw new BackendApiError({
    status: 503,
    code: 'site_builder_secret_missing',
    userMessage:
      'Launch cannot create your owner account yet because server setup is incomplete. Ask your host to enable automatic account approval, then try again.',
    data,
    launchStep: LAUNCH_STEP,
  });
}

function ownerFromRegister(
  reg: Awaited<ReturnType<typeof serverRegister>>,
  emailVerificationPending: boolean
): Promise<AuthenticatedOwner> {
  const access = reg.access;
  if (!access) {
    if (!siteBuilderRegistrationConfigured()) {
      throwSiteBuilderProvisionMisconfigured(reg);
    }
    throw new BackendApiError({
      status: 502,
      code: 'registration_failed',
      userMessage:
        'Registration did not finish — the server could not sign you in automatically. Try again, or sign in on the owner dashboard if you already have an account.',
      data: reg,
      launchStep: LAUNCH_STEP,
    });
  }
  const companyId = reg.company.id;
  return serverGetCompany(access, companyId).then((company) => ({
    accessToken: access,
    refreshToken: reg.refresh,
    companyId,
    company,
    resumed: false,
    emailVerificationPending,
  }));
}

async function ownerFromSuperuserTenantLaunch(
  accessToken: string,
  state: OnboardingState
): Promise<AuthenticatedOwner> {
  if (!siteBuilderRegistrationConfigured()) {
    throwSiteBuilderProvisionMisconfigured();
  }
  const email = state.email?.trim() || '';
  const launched = await serverLaunchTenantCompany(accessToken, {
    companyName: state.companyName || 'My Company',
    companyEmail: state.contactEmail || email,
  });
  if (!launched.tenant_launched || !launched.company?.id) {
    throw new BackendApiError({
      status: 502,
      code: 'tenant_launch_failed',
      userMessage: 'Could not create your business on the server. Try again or contact support.',
      data: launched,
      launchStep: LAUNCH_STEP,
    });
  }
  const companyId = launched.company.id;
  const company = await serverGetCompany(accessToken, companyId);
  return {
    accessToken,
    refreshToken: undefined,
    companyId,
    company,
    resumed: false,
    emailVerificationPending: false,
  };
}

async function loginOwnerWithPassword(
  email: string,
  password: string,
  state: OnboardingState
): Promise<AuthenticatedOwner> {
  const login = await serverLogin(email, password);
  if (login.user?.is_superuser) {
    return ownerFromSuperuserTenantLaunch(login.access, state);
  }
  const companyId = login.company?.id;
  if (!companyId) {
    throw new BackendApiError({
      status: 400,
      code: 'company_context_required',
      userMessage:
        'Login succeeded but no company was returned. Contact support if you already launched a site.',
      launchStep: LAUNCH_STEP,
    });
  }
  const company = await serverGetCompany(login.access, companyId);
  return {
    accessToken: login.access,
    refreshToken: login.refresh,
    companyId,
    company,
    resumed: true,
    emailVerificationPending: false,
  };
}

export type AuthenticateOnboardingOwnerOptions = {
  socialProofToken?: string;
};

async function authenticateSocialOnboardingOwner(
  state: OnboardingState,
  socialProofToken: string
): Promise<AuthenticatedOwner> {
  const email = state.email!.trim();
  if (state.accessToken && state.backendCompanyId) {
    try {
      const company = await serverGetCompany(state.accessToken, state.backendCompanyId);
      return {
        accessToken: state.accessToken,
        refreshToken: state.refreshToken,
        companyId: state.backendCompanyId,
        company,
        resumed: true,
      };
    } catch {
      // stale token — fall through
    }
  }

  const existing =
    Boolean(state.socialEmailExists) || Boolean(state.ownerEmailUseExistingAccount);

  if (existing) {
    try {
      const login = await serverSocialLogin(socialProofToken);
      if (login.user?.is_superuser) {
        return ownerFromSuperuserTenantLaunch(login.access, state);
      }
      const companyId = login.company?.id;
      if (!companyId) {
        throw new BackendApiError({
          status: 400,
          code: 'company_context_required',
          userMessage:
            'Login succeeded but no company was returned. Contact support if you already launched a site.',
          launchStep: LAUNCH_STEP,
        });
      }
      const company = await serverGetCompany(login.access, companyId);
      return {
        accessToken: login.access,
        refreshToken: login.refresh,
        companyId,
        company,
        resumed: true,
        emailVerificationPending: false,
      };
    } catch (err) {
      if (!(err instanceof BackendApiError)) throw err;
      err.launchStep = LAUNCH_STEP;
      throw err;
    }
  }

  if (!siteBuilderRegistrationConfigured()) {
    throwSiteBuilderProvisionMisconfigured();
  }
  const reg = await serverSocialRegister({
    social_proof_token: socialProofToken,
    email,
    firstName: state.firstName,
    lastName: state.lastName,
    companyName: state.companyName || 'My Company',
    companyEmail: state.contactEmail || email,
  });
  return ownerFromRegister(reg, Boolean(reg.email_verification_required && reg.access));
}

export async function authenticateOnboardingOwner(
  state: OnboardingState,
  options?: AuthenticateOnboardingOwnerOptions
): Promise<AuthenticatedOwner> {
  if (state.authMode === 'social') {
    if (!state.email) {
      throw new BackendApiError({
        status: 400,
        code: 'authentication_required',
        userMessage: 'Owner email is required to launch.',
        launchStep: LAUNCH_STEP,
      });
    }
    const socialProofToken = options?.socialProofToken?.trim();
    if (!socialProofToken) {
      throw new BackendApiError({
        status: 401,
        code: 'social_proof_expired',
        userMessage:
          'Your social sign-in expired. Please sign in with your provider again.',
        launchStep: LAUNCH_STEP,
      });
    }
    return authenticateSocialOnboardingOwner(state, socialProofToken);
  }

  if (!state.email || !state.password) {
    throw new BackendApiError({
      status: 400,
      code: 'authentication_required',
      userMessage: 'Account email and password are required to launch.',
      launchStep: LAUNCH_STEP,
    });
  }

  const email = state.email.trim();
  const { password } = state;

  if (state.accessToken && state.backendCompanyId) {
    try {
      const company = await serverGetCompany(state.accessToken, state.backendCompanyId);
      return {
        accessToken: state.accessToken,
        refreshToken: state.refreshToken,
        companyId: state.backendCompanyId,
        company,
        resumed: true,
      };
    } catch {
      // stale token — fall through
    }
  }

  const availability = await serverCheckRegistrationEmail(email);

  if (!availability.registered) {
    if (!siteBuilderRegistrationConfigured()) {
      throwSiteBuilderProvisionMisconfigured({ availability });
    }
    const reg = await serverRegister({
      email,
      password,
      companyName: state.companyName || 'My Company',
      companyEmail: state.contactEmail || email,
      firstName: state.firstName,
      lastName: state.lastName,
    });
    const verifyPending = Boolean(reg.email_verification_required && reg.access);
    return ownerFromRegister(reg, verifyPending);
  }

  try {
    return await loginOwnerWithPassword(email, password, state);
  } catch (err) {
    if (!(err instanceof BackendApiError)) {
      throw err;
    }
    if (err.code === 'invalid_credentials') {
      throwEmailRegisteredWrongPassword(email, {
        data: { loginError: err.data, registrationCheck: availability },
        upstream: err.upstream,
      });
    }
    err.launchStep = LAUNCH_STEP;
    throw err;
  }
}

export async function ensureShopCategory(
  accessToken: string,
  companyId: string,
  existingCategoryId?: string,
  /** Site language for the default category label sent to the backend. */
  preferredLanguage = 'en'
): Promise<string> {
  if (existingCategoryId) return existingCategoryId;
  const { defaultShopCategoryName } = await import('@/lib/onboarding/onboarding-page-content');
  const label = defaultShopCategoryName(preferredLanguage);
  const categories = await serverListCategories(accessToken, companyId);
  const shop = categories.find(
    (c) =>
      c.slug === 'shop' ||
      c.name.toLowerCase() === 'shop' ||
      c.name.toLowerCase() === label.toLowerCase()
  );
  if (shop) return shop.id;
  const created = await serverCreateCategory(accessToken, companyId, label);
  return created.id;
}