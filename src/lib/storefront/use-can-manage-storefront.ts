'use client';

import { getAuthSessionMeta } from '@/lib/auth-session';
import { useAuth } from '@/lib/auth-context';
import { getCustomerSession } from '@/lib/customer-auth/storage';
import { useCustomerAuth } from '@/lib/customer-auth/customer-auth-context';
import { userCanManageStorefront } from '@/lib/storefront/storefront-role';

function manageFromStoredSession(): boolean {
  if (typeof window === 'undefined') return false;
  const session = getCustomerSession();
  if (session?.profile.canManageSite) return true;
  const meta = getAuthSessionMeta();
  if (!meta) return false;
  return userCanManageStorefront({
    isCompanyOwner: meta.isCompanyOwner,
    profileRole: meta.profileRole,
    isStaff: meta.isStaff,
    isSuperuser: meta.isSuperuser,
  });
}

export function useCanManageStorefront(): {
  canManage: boolean;
  isLoading: boolean;
  isAuthenticated: boolean;
} {
  const { canManageSite, isAuthenticated: customerAuthed, loading: customerLoading } =
    useCustomerAuth();
  const {
    canManageCompany,
    isAuthenticated: ownerAuthed,
    isLoading: ownerLoading,
  } = useAuth();

  const storedCanManage = manageFromStoredSession();
  const canManage = Boolean(canManageSite || canManageCompany || storedCanManage);
  const isAuthenticated = Boolean(customerAuthed || ownerAuthed);
  const isLoading = customerLoading || ownerLoading;

  return { canManage, isLoading, isAuthenticated };
}