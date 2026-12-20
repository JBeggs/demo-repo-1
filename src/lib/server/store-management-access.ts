import { loadSiteConfigFromDisk } from './load-site-config';
import { mockApiEnabled } from './mock-backend';
import { resolveBackendStoreManagementAccess } from './backend-tenant-profile';
import { BACKEND_CUSTOMER_ME_PATH } from './backend-http';

export type StoreManagementAccessResult =
  | { status: 'unauthorized' }
  | { status: 'ok'; canManage: boolean; email: string };

export async function resolveStoreManagementAccess(
  accessToken: string
): Promise<StoreManagementAccessResult> {
  const config = await loadSiteConfigFromDisk();

  if (mockApiEnabled()) {
    if (accessToken === 'mock-superuser' || accessToken === 'mock-access') {
      return { status: 'ok', canManage: true, email: 'owner@example.com' };
    }
    if (accessToken.startsWith('mock-customer-')) {
      return { status: 'ok', canManage: false, email: 'shopper@example.com' };
    }
    return { status: 'unauthorized' };
  }

  return resolveBackendStoreManagementAccess(
    accessToken,
    config?.companyId ?? null,
    config?.companySlug ?? null
  );
}

/** Used in tests to ensure we never call removed /auth/user/ again. */
export const STORE_MANAGEMENT_PROFILE_PROBE_PATH = BACKEND_CUSTOMER_ME_PATH;