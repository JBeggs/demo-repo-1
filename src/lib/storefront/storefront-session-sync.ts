import { auth, persistOwnerLoginSession } from '@/lib/api';
import { getAuthSessionMeta } from '@/lib/auth-session';
import {
  getCustomerSession,
  getCustomerTokens,
  setCustomerSession,
} from '@/lib/customer-auth/storage';
import type { CustomerSession } from '@/lib/customer-auth/types';
import type { Company } from '@/lib/types';

/** Bearer token for the single storefront session (customer storage is canonical). */
export function getStorefrontBearerToken(): string | null {
  const customer = getCustomerTokens()?.access;
  if (customer) return customer;
  return auth.getTokens()?.access ?? null;
}

export function customerSessionRoleIsKnown(session: CustomerSession | null): boolean {
  if (!session) return false;
  if (session.profile.canManageSite) return true;
  if (session.profile.isStoreOwner) return true;
  if (Object.prototype.hasOwnProperty.call(session.profile, 'canManageSite')) {
    return true;
  }
  return false;
}

export function patchCustomerSessionCanManage(canManageSite: boolean): CustomerSession | null {
  const session = getCustomerSession();
  if (!session) return null;
  const next: CustomerSession = {
    ...session,
    profile: {
      ...session.profile,
      canManageSite,
      isStoreOwner: canManageSite,
    },
  };
  setCustomerSession(next);
  return next;
}

/** Mirror customer JWT + company into owner API storage (same session, legacy readers). */
export function mirrorCustomerSessionToOwnerStorage(session: CustomerSession): void {
  const company = {
    id: session.companyId,
    slug: session.companySlug,
    name: session.companySlug,
    email: session.profile.email,
    address_country: 'ZA',
    currency: 'ZAR',
    timezone: 'Africa/Johannesburg',
    language: 'en',
    status: 'active',
    plan: 'free',
    created_at: '',
    updated_at: '',
  } as Company;
  const meta = typeof window !== 'undefined' ? getAuthSessionMeta() : null;
  persistOwnerLoginSession({
    access: session.access,
    refresh: session.refresh,
    user: {
      id: 0,
      email: session.profile.email,
      first_name: session.profile.firstName,
      last_name: session.profile.lastName,
      is_owner: session.profile.canManageSite,
      is_staff: meta?.isStaff,
      is_superuser: meta?.isSuperuser,
    },
    company,
  });
}