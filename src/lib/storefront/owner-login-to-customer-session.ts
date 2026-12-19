import type { CustomerSession } from '@/lib/customer-auth/types';
import type { LoginResponse } from '@/lib/types';
import type { DeployedSiteTenant } from '@/lib/owner/deployed-site-tenant';
import { storefrontLoginCanManageSite } from '@/lib/storefront/storefront-role';
import type { TenantLoginPayload } from '@/lib/storefront/storefront-role';

export function ownerLoginResponseToCustomerSession(
  response: LoginResponse,
  deployedTenant?: DeployedSiteTenant | null
): CustomerSession {
  const companyId = response.company?.id ?? deployedTenant?.companyId;
  const companySlug = response.company?.slug ?? deployedTenant?.companySlug;
  if (!companyId || !companySlug) {
    throw new Error(
      'Sign-in is missing company context for this site. Choose a business on login or launch a new site.'
    );
  }
  const tenant: TenantLoginPayload = {
    access: response.access,
    refresh: response.refresh,
    user: response.user,
    company: {
      id: companyId,
      slug: companySlug,
      is_owner: response.company?.is_owner ?? response.user?.is_owner,
    },
    profile: response.profile ? { role: response.profile.role } : undefined,
  };
  const canManageSite = storefrontLoginCanManageSite(tenant);
  return {
    access: response.access,
    refresh: response.refresh,
    companyId,
    companySlug,
    profile: {
      email: response.user?.email || '',
      firstName: response.user?.first_name || '',
      lastName: response.user?.last_name || '',
      phone: '',
      isStoreOwner: canManageSite,
      canManageSite,
    },
  };
}