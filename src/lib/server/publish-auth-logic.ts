/**
 * Pure helpers aligned with ecommerce.permissions.user_may_manage_company checks
 * via backend PATCH probe (authoritative).
 */

export function unwrapApiData<T>(payload: unknown): T {
  if (payload && typeof payload === 'object' && 'data' in payload) {
    return (payload as { data: T }).data;
  }
  return payload as T;
}

export function companyMeMatchesRequest(
  meCompanyId: string,
  requestedCompanyId: string
): boolean {
  return meCompanyId === requestedCompanyId;
}

/** True when PATCH /v1/companies/{id}/ was allowed (not 401/403/404). */
export function patchProbeIndicatesManagePermission(status: number): boolean {
  if (status === 403 || status === 404) return false;
  if (status === 200 || status === 400) return true;
  return false;
}