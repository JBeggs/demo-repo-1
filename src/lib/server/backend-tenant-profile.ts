import type { TenantLoginPayload } from '@/lib/storefront/storefront-role';
import { storefrontLoginCanManageSite } from '@/lib/storefront/storefront-role';
import {
  BACKEND_COMPANY_CURRENT_PATH,
  BACKEND_CUSTOMER_ME_PATH,
  backendAuthedFetch,
  backendHttpErrorMessage,
  readBackendErrorMessage,
  unwrapBackendData,
} from './backend-http';
import { mockApiEnabled, mockBackend } from './mock-backend';
import { BackendApiError } from './backend-api-error';

export type BackendCompanyCurrent = {
  email?: string;
  is_owner?: boolean;
  user?: {
    email?: string;
    is_owner?: boolean;
    is_staff?: boolean;
    is_superuser?: boolean;
  };
  profile?: { role?: string };
  membership?: { role?: string; is_owner?: boolean };
};

export function tenantPayloadFromCompanyCurrent(
  accessToken: string,
  body: BackendCompanyCurrent,
  companyId?: string,
  companySlug?: string
): TenantLoginPayload {
  const user = body.user;
  return {
    access: accessToken,
    refresh: '',
    user: user
      ? {
          email: user.email ?? body.email,
          is_owner: user.is_owner ?? body.is_owner ?? body.membership?.is_owner,
          is_staff: user.is_staff,
          is_superuser: user.is_superuser,
        }
      : body.email
        ? {
            email: body.email,
            is_owner: body.is_owner ?? body.membership?.is_owner,
          }
        : undefined,
    company: companyId
      ? {
          id: companyId,
          slug: companySlug || '',
          is_owner: body.is_owner ?? body.membership?.is_owner ?? body.user?.is_owner,
        }
      : undefined,
    profile: {
      role: body.profile?.role ?? body.membership?.role,
    },
  };
}

/** Resolve manage access from real backend routes (not /auth/user/). */
export async function resolveBackendStoreManagementAccess(
  accessToken: string,
  companyId: string | null | undefined,
  companySlug: string | null | undefined
): Promise<
  | { status: 'unauthorized' }
  | { status: 'ok'; canManage: boolean; email: string }
> {
  const customerRes = await backendAuthedFetch(
    BACKEND_CUSTOMER_ME_PATH,
    accessToken,
    companyId,
    { method: 'GET' }
  );

  if (customerRes.status === 401) {
    return { status: 'unauthorized' };
  }
  if (customerRes.status === 404) {
    throw new Error(backendHttpErrorMessage(404, BACKEND_CUSTOMER_ME_PATH));
  }
  if (customerRes.ok) {
    return { status: 'ok', canManage: false, email: '' };
  }
  if (customerRes.status !== 403) {
    throw new Error(await readBackendErrorMessage(customerRes, BACKEND_CUSTOMER_ME_PATH));
  }

  const companyRes = await backendAuthedFetch(
    BACKEND_COMPANY_CURRENT_PATH,
    accessToken,
    companyId,
    { method: 'GET' }
  );
  if (companyRes.status === 401) {
    return { status: 'unauthorized' };
  }
  if (companyRes.status === 404) {
    throw new Error(backendHttpErrorMessage(404, BACKEND_COMPANY_CURRENT_PATH));
  }
  if (!companyRes.ok) {
    throw new Error(await readBackendErrorMessage(companyRes, BACKEND_COMPANY_CURRENT_PATH));
  }

  const body = unwrapBackendData<BackendCompanyCurrent>(await companyRes.json());
  const tenant = tenantPayloadFromCompanyCurrent(
    accessToken,
    body,
    companyId ?? undefined,
    companySlug ?? undefined
  );
  const email = (tenant.user?.email || body.email || '').trim();
  return {
    status: 'ok',
    canManage: storefrontLoginCanManageSite(tenant),
    email,
  };
}

export async function fetchBackendCompanyCurrent(
  accessToken: string,
  companyId?: string | null
): Promise<BackendCompanyCurrent | null> {
  if (mockApiEnabled()) {
  try {
      return mockBackend.companyCurrent(accessToken, companyId);
    } catch (err) {
      if (err instanceof BackendApiError && err.status === 400) return null;
      if (err instanceof BackendApiError && (err.status === 401 || err.status === 403)) {
        return null;
      }
      throw err;
    }
  }

  const res = await backendAuthedFetch(BACKEND_COMPANY_CURRENT_PATH, accessToken, companyId, {
    method: 'GET',
  });
  if (res.status === 400) return null;
  if (res.status === 401 || res.status === 403) return null;
  if (res.status === 404) {
    throw new Error(backendHttpErrorMessage(404, BACKEND_COMPANY_CURRENT_PATH));
  }
  if (!res.ok) {
    throw new Error(await readBackendErrorMessage(res, BACKEND_COMPANY_CURRENT_PATH));
  }
  return unwrapBackendData<BackendCompanyCurrent>(await res.json());
}