import { clearAuthSessionMeta } from '@/lib/auth-session';
import {
  clearCustomerSession,
  getCustomerSession,
  getCustomerTokens,
  setCustomerSession,
} from '@/lib/customer-auth/storage';
import { loadOwnerLaunchSession, saveOwnerLaunchSession } from '@/lib/onboarding/onboarding-owner-launch-session';
import { resolveOwnerApiCredentials } from '@/lib/owner-api-session';
import { readDeployedSiteTenantFromDom } from '@/lib/owner/deployed-site-tenant';
import type { AuthTokens } from '@/lib/types';

const LEGACY_TOKENS_KEY = 'auth_tokens';
const LEGACY_COMPANY_KEY = 'company_id';

export function readLegacyAuthTokens(): AuthTokens | null {
  if (typeof window === 'undefined') return null;
  const stored = localStorage.getItem(LEGACY_TOKENS_KEY);
  if (!stored) return null;
  try {
    return JSON.parse(stored) as AuthTokens;
  } catch {
    return null;
  }
}

function readOnboardingLaunchAuthTokens(): AuthTokens | null {
  const launch = loadOwnerLaunchSession();
  if (!launch?.accessToken) return null;
  return {
    access: launch.accessToken,
    refresh: launch.refreshToken || '',
  };
}

/** Tokens used for refresh (storefront customer session preferred over legacy owner keys). */
export function readOwnerRefreshTokens(): AuthTokens | null {
  if (typeof window === 'undefined') return null;
  const customer = getCustomerTokens();
  if (customer?.access && customer.refresh) return customer;
  const legacy = readLegacyAuthTokens();
  if (legacy?.access && legacy.refresh) return legacy;
  const launch = readOnboardingLaunchAuthTokens();
  if (launch?.access && launch.refresh) return launch;
  return legacy?.access ? legacy : launch;
}

export function readOwnerApiCredentials(): { access: string | null; companyId: string | null } {
  if (typeof window === 'undefined') {
    return { access: null, companyId: null };
  }
  const resolved = resolveOwnerApiCredentials({
    customerTokens: getCustomerTokens(),
    customerSession: getCustomerSession(),
    authTokens: readLegacyAuthTokens(),
    legacyCompanyId: localStorage.getItem(LEGACY_COMPANY_KEY),
    deployedSiteTenant: readDeployedSiteTenantFromDom(),
  });
  if (resolved.access && resolved.companyId) {
    return resolved;
  }
  const launch = loadOwnerLaunchSession();
  if (!launch) return resolved;
  return {
    access: resolved.access ?? launch.accessToken,
    companyId: resolved.companyId ?? launch.backendCompanyId,
  };
}

/**
 * Persist refreshed tokens so both storefront customer storage and legacy owner readers stay in sync.
 */
export function persistOwnerAuthTokens(tokens: AuthTokens): void {
  if (typeof window === 'undefined') return;
  const hadCustomer = Boolean(getCustomerTokens()?.refresh || getCustomerSession());
  const hadLegacy = Boolean(readLegacyAuthTokens());
  const launch = loadOwnerLaunchSession();

  if (hadCustomer) {
    const session = getCustomerSession();
    if (session) {
      setCustomerSession({
        ...session,
        access: tokens.access,
        refresh: tokens.refresh,
      });
    } else {
      localStorage.setItem(
        'store_customer_tokens',
        JSON.stringify({ access: tokens.access, refresh: tokens.refresh })
      );
    }
  }

  if (hadLegacy || hadCustomer || launch) {
    localStorage.setItem(LEGACY_TOKENS_KEY, JSON.stringify(tokens));
    if (launch?.backendCompanyId) {
      localStorage.setItem(LEGACY_COMPANY_KEY, launch.backendCompanyId);
    }
  }

  if (launch) {
    saveOwnerLaunchSession({
      ...launch,
      accessToken: tokens.access,
      refreshToken: tokens.refresh,
    });
  }
}

export function clearOwnerAuthSession(): void {
  if (typeof window === 'undefined') return;
  clearCustomerSession();
  localStorage.removeItem(LEGACY_TOKENS_KEY);
  localStorage.removeItem(LEGACY_COMPANY_KEY);
  clearAuthSessionMeta();
}