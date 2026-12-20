'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import {
  clearCustomerSession,
  getCustomerSession,
  getCustomerTokens,
  setCustomerSession,
} from './storage';
import type { CustomerProfile, CustomerSession } from './types';
import {
  STOREFRONT_OWNER_SESSION_EVENT,
  STOREFRONT_SESSION_REFRESHED,
} from '@/lib/auth-events';
import { storeAuthSessionMeta } from '@/lib/auth-session';
import { mirrorCustomerSessionToOwnerStorage } from '@/lib/storefront/storefront-session-sync';
import type { LoginResponse } from '@/lib/types';
import { ownerLoginResponseToCustomerSession } from '@/lib/storefront/owner-login-to-customer-session';
import { readDeployedSiteTenantFromDom } from '@/lib/owner/deployed-site-tenant';
import type { StorefrontSignInRole } from '@/lib/storefront/storefront-role';
import { resolveStorefrontRoleFromStoredSession } from '@/lib/storefront/refresh-storefront-role';

type SignInResult = { role: StorefrontSignInRole };

type CustomerAuthContextValue = {
  session: CustomerSession | null;
  profile: CustomerProfile | null;
  isAuthenticated: boolean;
  isStoreOwner: boolean;
  canManageSite: boolean;
  loading: boolean;
  login: (email: string, password: string) => Promise<SignInResult>;
  register: (input: {
    email: string;
    password: string;
    firstName: string;
    lastName: string;
    phone: string;
  }) => Promise<void>;
  logout: () => void;
  refreshSession: () => void;
};

const CustomerAuthContext = createContext<CustomerAuthContextValue | null>(null);

export function CustomerAuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<CustomerSession | null>(null);
  const [loading, setLoading] = useState(true);

  const refreshSession = useCallback(() => {
    setSession(getCustomerSession());
  }, []);

  useEffect(() => {
    refreshSession();
    setLoading(false);
  }, [refreshSession]);

  useEffect(() => {
    const onRefreshed = () => refreshSession();
    window.addEventListener(STOREFRONT_SESSION_REFRESHED, onRefreshed);
    return () => window.removeEventListener(STOREFRONT_SESSION_REFRESHED, onRefreshed);
  }, [refreshSession]);

  const login = useCallback(async (email: string, password: string): Promise<SignInResult> => {
    const res = await fetch('/api/store/sign-in', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
    });
    const data = (await res.json()) as {
      role?: StorefrontSignInRole;
      error?: string;
      owner?: LoginResponse;
      session?: CustomerSession;
    };
    if (!res.ok) throw new Error(data.error || 'Login failed');

    if (data.role === 'manager') {
      const owner = data.owner as LoginResponse;
      if (!owner?.access) {
        throw new Error('Sign-in returned an invalid manager response');
      }
      const customerSession = ownerLoginResponseToCustomerSession(
        owner,
        readDeployedSiteTenantFromDom()
      );
      setCustomerSession(customerSession);
      setSession(customerSession);
      mirrorCustomerSessionToOwnerStorage(customerSession);
      storeAuthSessionMeta({
        isCompanyOwner: true,
        profileRole: owner.profile?.role ?? 'business_owner',
        isStaff: owner.user?.is_staff,
        isSuperuser: owner.user?.is_superuser,
      });
      window.dispatchEvent(
        new CustomEvent(STOREFRONT_OWNER_SESSION_EVENT, { detail: owner })
      );
    } else if (data.role === 'shopper' && data.session) {
      const next = data.session as CustomerSession;
      setCustomerSession(next);
      setSession(next);
    } else {
      throw new Error('Sign-in returned an invalid response');
    }

    const role = data.role ?? resolveStorefrontRoleFromStoredSession();
    if (!role) {
      throw new Error('Sign-in did not return a role');
    }
    setSession(getCustomerSession());
    return { role };
  }, []);

  const register = useCallback(
    async (input: {
      email: string;
      password: string;
      firstName: string;
      lastName: string;
      phone: string;
    }) => {
      const res = await fetch('/api/store/customer/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(input),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Sign up failed');
      const next = data as CustomerSession;
      setCustomerSession(next);
      setSession(next);
    },
    []
  );

  const logout = useCallback(() => {
    clearCustomerSession();
    setSession(null);
    void fetch('/api/store/customer/logout', { method: 'POST' });
  }, []);

  const canManageSite = Boolean(session?.profile.canManageSite);

  const value = useMemo(
    () => ({
      session,
      profile: session?.profile ?? null,
      isAuthenticated: Boolean(session?.access || getCustomerTokens()?.access),
      isStoreOwner: canManageSite,
      canManageSite,
      loading,
      login,
      register,
      logout,
      refreshSession,
    }),
    [canManageSite, loading, login, logout, register, refreshSession, session]
  );

  return (
    <CustomerAuthContext.Provider value={value}>{children}</CustomerAuthContext.Provider>
  );
}

export function useCustomerAuth() {
  const ctx = useContext(CustomerAuthContext);
  if (!ctx) {
    throw new Error('useCustomerAuth must be used within CustomerAuthProvider');
  }
  return ctx;
}