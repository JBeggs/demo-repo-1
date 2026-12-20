import type { AuthTokens } from '@/lib/types';
import type { CustomerSession } from '@/lib/customer-auth/types';
import type { DeployedSiteTenant } from '@/lib/owner/deployed-site-tenant';

/** Owner catalog API auth: canonical storefront customer session, then legacy owner keys. */
export function resolveOwnerApiCredentials(input: {
  customerTokens: { access: string; refresh: string } | null;
  customerSession: CustomerSession | null;
  authTokens: AuthTokens | null;
  legacyCompanyId: string | null;
  /** Launched site tenant from site-config when login returned no company (e.g. platform superuser). */
  deployedSiteTenant?: DeployedSiteTenant | null;
}): { access: string | null; companyId: string | null; companySlug: string | null } {
  const tokens =
    input.customerTokens?.access && input.customerTokens.refresh
      ? input.customerTokens
      : input.authTokens;
  const legacyCompanyId = input.legacyCompanyId?.trim() || null;
  const sessionCompanyId = input.customerSession?.companyId?.trim() || null;
  const deployed = input.deployedSiteTenant;
  const companyId = sessionCompanyId ?? legacyCompanyId ?? deployed?.companyId ?? null;
  const sessionSlug = input.customerSession?.companySlug?.trim() || null;
  const companySlug =
    sessionSlug ??
    (sessionCompanyId || legacyCompanyId ? null : deployed?.companySlug ?? null);
  return {
    access: tokens?.access ?? null,
    companyId,
    companySlug: companySlug || null,
  };
}