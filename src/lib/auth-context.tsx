'use client';

import { createContext, useContext, useEffect, useState, useCallback, type ReactNode } from 'react';
import { useRouter } from 'next/navigation';
import { auth, companies, getOwnerApiCredentials, persistOwnerLoginSession } from './api';
import { AUTH_SESSION_EXPIRED_EVENT } from './auth-events';
import type { User, Company, LoginProfile, LoginResponse, RegisterData, RegisterResponse } from './types';
import { clearAuthSessionMeta, getAuthSessionMeta, storeAuthSessionMeta } from './auth-session';
import { userCanManageStorefront } from './storefront/storefront-role';
import { STOREFRONT_OWNER_SESSION_EVENT, STOREFRONT_SESSION_REFRESHED } from './auth-events';
import { clearCustomerSession, getCustomerSession, getCustomerTokens } from '@/lib/customer-auth/storage';
import {
  getStorefrontBearerToken,
  mirrorCustomerSessionToOwnerStorage,
} from '@/lib/storefront/storefront-session-sync';
import { refreshStorefrontRoleFromApi } from '@/lib/storefront/refresh-storefront-role';
import { customerSessionRoleIsKnown } from '@/lib/storefront/storefront-session-sync';
import { ownerLoginResponseToCustomerSession } from '@/lib/storefront/owner-login-to-customer-session';
import { readDeployedSiteTenantFromDom } from '@/lib/owner/deployed-site-tenant';
import { setCustomerSession } from '@/lib/customer-auth/storage';

interface AuthContextValue {
  user: User | null;
  profile: LoginProfile | null;
  company: Company | null;
  isCompanyOwner: boolean;
  canManageCompany: boolean;
  isSuperuser: boolean;
  isAuthenticated: boolean;
  isLoading: boolean;
  applyOwnerLoginResponse: (response: LoginResponse) => void;
  login: (email: string, password: string) => Promise<LoginResponse>;
  register: (data: RegisterData) => Promise<RegisterResponse>;
  logout: () => void;
  refreshCompany: () => Promise<void>;
  setCompany: (company: Company) => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<LoginProfile | null>(null);
  const [company, setCompany] = useState<Company | null>(null);
  const [isCompanyOwner, setIsCompanyOwner] = useState(false);
  const [isSuperuser, setIsSuperuser] = useState(false);
  const [canManageCompany, setCanManageCompany] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  const applySessionFromLogin = useCallback((response: LoginResponse | RegisterResponse) => {
    if ('user' in response && response.user) {
      setUser(response.user);
    }
    if (response.profile) {
      setProfile(response.profile);
    }
    if (response.company) {
      setCompany(response.company);
    }
    const owner = Boolean(
      response.user?.is_owner ??
        ('company' in response ? response.company?.is_owner : false)
    );
    setIsCompanyOwner(owner);
    setIsSuperuser(Boolean(response.user?.is_superuser));
    const manage = userCanManageStorefront({
      isCompanyOwner: owner,
      profileRole: response.profile?.role ?? null,
      isStaff: response.user?.is_staff,
      isSuperuser: response.user?.is_superuser,
    });
    setCanManageCompany(manage);
    storeAuthSessionMeta({
      isCompanyOwner: owner,
      profileRole: response.profile?.role ?? null,
      isStaff: response.user?.is_staff,
      isSuperuser: response.user?.is_superuser,
    });
  }, []);

  const applyOwnerLoginResponse = useCallback(
    (response: LoginResponse) => {
      try {
        const customerSession = ownerLoginResponseToCustomerSession(
          response,
          readDeployedSiteTenantFromDom()
        );
        setCustomerSession(customerSession);
      } catch {
        persistOwnerLoginSession(response);
      }
      applySessionFromLogin(response);
    },
    [applySessionFromLogin]
  );

  const refreshCompany = useCallback(async () => {
    const creds = getOwnerApiCredentials();
    if (!creds.companyId) {
      setCompany(null);
      return;
    }
    const currentCompany = await companies.getCurrent();
    setCompany(currentCompany);
  }, []);

  const hydrateStorefrontCustomerSession = useCallback(async (): Promise<boolean> => {
    const tokens = getCustomerTokens();
    const session = getCustomerSession();
    if (!tokens?.access || !session) return false;

    mirrorCustomerSessionToOwnerStorage(session);
    setUser({
      id: 0,
      email: session.profile.email,
      first_name: session.profile.firstName,
      last_name: session.profile.lastName,
    });

    let canManage = session.profile.canManageSite;
    if (!customerSessionRoleIsKnown(session)) {
      try {
        const role = await refreshStorefrontRoleFromApi();
        canManage = role === 'manager';
      } catch (e) {
        if (e instanceof Error && e.message === 'Sign in required') {
          clearCustomerSession();
          auth.logout();
          return false;
        }
        throw e;
      }
    }

    setIsCompanyOwner(canManage);
    setCanManageCompany(canManage);
    storeAuthSessionMeta({
      isCompanyOwner: canManage,
      profileRole: null,
    });
    return true;
  }, []);

  useEffect(() => {
    const initAuth = async () => {
      setIsLoading(true);
      try {
        const fromCustomer = await hydrateStorefrontCustomerSession();
        if (fromCustomer) {
          try {
            await refreshCompany();
          } catch {
            // keep storefront session even if company GET fails
          }
          return;
        }

        if (!auth.isAuthenticated()) {
          return;
        }

        const meta = getAuthSessionMeta();
        if (meta) {
          setIsCompanyOwner(meta.isCompanyOwner);
          if (meta.profileRole) {
            setProfile({ role: meta.profileRole as LoginProfile['role'] });
          }
          if (meta.isSuperuser) setIsSuperuser(true);
          if (meta.isStaff || meta.isSuperuser) {
            setUser((prev) => ({
              id: prev?.id ?? 0,
              email: prev?.email ?? '',
              is_staff: meta.isStaff,
              is_superuser: meta.isSuperuser,
            }));
          }
          setCanManageCompany(
            userCanManageStorefront({
              isCompanyOwner: meta.isCompanyOwner,
              profileRole: meta.profileRole,
              isStaff: meta.isStaff,
              isSuperuser: meta.isSuperuser,
            })
          );
        }

        try {
          await refreshCompany();
        } catch {
          if (getOwnerApiCredentials().companyId) {
            auth.logout();
            clearAuthSessionMeta();
          }
        }
      } finally {
        setIsLoading(false);
      }
    };

    void initAuth();
  }, [hydrateStorefrontCustomerSession, refreshCompany]);

  useEffect(() => {
    const onSessionExpired = () => {
      setUser(null);
      setProfile(null);
      setCompany(null);
      setIsSuperuser(false);
      setCanManageCompany(false);
      clearCustomerSession();
      router.push('/login');
    };
    window.addEventListener(AUTH_SESSION_EXPIRED_EVENT, onSessionExpired);
    return () => window.removeEventListener(AUTH_SESSION_EXPIRED_EVENT, onSessionExpired);
  }, [router]);

  useEffect(() => {
    const onStorefrontOwner = (event: Event) => {
      const detail = (event as CustomEvent<LoginResponse>).detail;
      if (detail) applyOwnerLoginResponse(detail);
    };
    window.addEventListener(STOREFRONT_OWNER_SESSION_EVENT, onStorefrontOwner);
    return () => window.removeEventListener(STOREFRONT_OWNER_SESSION_EVENT, onStorefrontOwner);
  }, [applyOwnerLoginResponse]);

  useEffect(() => {
    const onSessionRefreshed = (event: Event) => {
      const canManage = (event as CustomEvent<{ canManage: boolean }>).detail?.canManage;
      if (typeof canManage !== 'boolean') return;
      setCanManageCompany(canManage);
      setIsCompanyOwner(canManage);
    };
    window.addEventListener(STOREFRONT_SESSION_REFRESHED, onSessionRefreshed);
    return () => window.removeEventListener(STOREFRONT_SESSION_REFRESHED, onSessionRefreshed);
  }, []);

  const login = async (email: string, password: string): Promise<LoginResponse> => {
    const response = await auth.login(email, password);
    applySessionFromLogin(response);
    return response;
  };

  const register = async (data: RegisterData): Promise<RegisterResponse> => {
    const response = await auth.register(data);
    applySessionFromLogin(response);
    return response;
  };

  const logout = () => {
    setUser(null);
    setProfile(null);
    setCompany(null);
    setIsCompanyOwner(false);
    setIsSuperuser(false);
    setCanManageCompany(false);
    clearCustomerSession();
    auth.logout();
    router.push('/login');
  };

  const isSuperuserEffective = Boolean(user?.is_superuser ?? isSuperuser);

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        company,
        isCompanyOwner,
        canManageCompany,
        isSuperuser: isSuperuserEffective,
        isAuthenticated: Boolean(getStorefrontBearerToken()),
        isLoading,
        applyOwnerLoginResponse,
        login,
        register,
        logout,
        refreshCompany,
        setCompany,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}