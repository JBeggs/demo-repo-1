import { userCanManageCompany } from '@/lib/company-permissions';

/** Raw tenant login payload from POST /auth/login/ with company_slug. */
export type TenantLoginPayload = {
  access: string;
  refresh: string;
  user?: {
    email?: string;
    first_name?: string;
    last_name?: string;
    is_owner?: boolean;
    is_staff?: boolean;
    is_superuser?: boolean;
  };
  company?: { id: string; slug: string; is_owner?: boolean };
  profile?: { phone?: string; role?: string };
};

export function userCanManageStorefront(input: {
  isCompanyOwner?: boolean;
  profileRole?: string | null;
  isStaff?: boolean;
  isSuperuser?: boolean;
}): boolean {
  if (input.isSuperuser || input.isStaff) return true;
  return userCanManageCompany(Boolean(input.isCompanyOwner), input.profileRole);
}

export function storefrontLoginCanManageSite(data: TenantLoginPayload): boolean {
  const isCompanyOwner = Boolean(data.user?.is_owner ?? data.company?.is_owner);
  return userCanManageStorefront({
    isCompanyOwner,
    profileRole: data.profile?.role ?? null,
    isStaff: data.user?.is_staff,
    isSuperuser: data.user?.is_superuser,
  });
}

export type StorefrontSignInRole = 'manager' | 'shopper';

export function storefrontSignInRole(data: TenantLoginPayload): StorefrontSignInRole {
  return storefrontLoginCanManageSite(data) ? 'manager' : 'shopper';
}