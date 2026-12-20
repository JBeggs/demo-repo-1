import { mockApiEnabled } from './mock-backend';
import { bearerTokenFromRequest } from './platform-session';
import { loadSiteConfigFromDisk } from './load-site-config';
import { fetchBackendCompanyCurrent } from './backend-tenant-profile';

/** True when the request bearer token belongs to a Django superuser (`user.is_superuser`). */
export async function requestHasBackendSuperuser(request: Request): Promise<boolean> {
  const accessToken = bearerTokenFromRequest(request);
  if (!accessToken) return false;

  if (mockApiEnabled()) {
    if (accessToken === 'mock-superuser') return true;
    if (request.headers.get('x-test-superuser') === '1') return true;
    return false;
  }

  const config = await loadSiteConfigFromDisk();
  const headerCompanyId = request.headers.get('x-company-id');
  const companyId = headerCompanyId || config?.companyId;
  const body = await fetchBackendCompanyCurrent(accessToken, companyId);
  if (!body) return false;
  return Boolean(body.user?.is_superuser);
}