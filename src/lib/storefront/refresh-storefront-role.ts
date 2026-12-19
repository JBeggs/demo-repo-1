import { STOREFRONT_SESSION_REFRESHED } from '@/lib/auth-events';
import type { StorefrontSignInRole } from '@/lib/storefront/storefront-role';
import {
  customerSessionRoleIsKnown,
  getStorefrontBearerToken,
  mirrorCustomerSessionToOwnerStorage,
  patchCustomerSessionCanManage,
} from '@/lib/storefront/storefront-session-sync';
import { getCustomerSession } from '@/lib/customer-auth/storage';

export function resolveStorefrontRoleFromStoredSession(): StorefrontSignInRole | null {
  const session = getCustomerSession();
  if (!customerSessionRoleIsKnown(session)) return null;
  return session!.profile.canManageSite ? 'manager' : 'shopper';
}

/**
 * For sessions missing role metadata only — uses GET /api/store/management-access
 * (backend /v1/customers/me/ + /companies/current/). Not used during sign-in.
 */
export async function refreshStorefrontRoleFromApi(): Promise<StorefrontSignInRole> {
  const token = getStorefrontBearerToken();
  if (!token) {
    throw new Error('Sign in required');
  }

  const stored = resolveStorefrontRoleFromStoredSession();
  if (stored) {
    return stored;
  }

  const res = await fetch('/api/store/management-access', {
    headers: { Authorization: `Bearer ${token}` },
  });
  const data = (await res.json()) as { canManage?: boolean; error?: string };

  if (res.status === 401) {
    throw new Error(data.error || 'Sign in required');
  }
  if (!res.ok) {
    throw new Error(data.error || 'Could not verify store access');
  }

  const canManage = Boolean(data.canManage);
  const session = patchCustomerSessionCanManage(canManage);
  if (canManage && session) {
    mirrorCustomerSessionToOwnerStorage(session);
  }

  window.dispatchEvent(
    new CustomEvent(STOREFRONT_SESSION_REFRESHED, { detail: { canManage } })
  );

  return canManage ? 'manager' : 'shopper';
}