import { refreshAccessToken } from '@/lib/auth/refresh-access-token';
import { notifyAuthSessionExpired } from '@/lib/auth-events';
import type { AuthTokens } from '@/lib/types';
import {
  clearOwnerAuthSession,
  persistOwnerAuthTokens,
  readOwnerApiCredentials,
  readOwnerRefreshTokens,
} from '@/lib/owner/owner-auth-tokens';

export class OwnerSessionExpiredError extends Error {
  readonly loginHref: string;

  constructor(loginHref: string) {
    super('Session expired');
    this.name = 'OwnerSessionExpiredError';
    this.loginHref = loginHref;
  }
}

export function isOwnerSessionExpiredError(error: unknown): error is OwnerSessionExpiredError {
  return error instanceof OwnerSessionExpiredError;
}

export function ownerLoginUrlWithNext(pathname?: string, search?: string): string {
  if (typeof window === 'undefined') return '/login';
  const path = pathname ?? window.location.pathname;
  const query = search ?? window.location.search;
  return `/login?next=${encodeURIComponent(`${path}${query}`)}`;
}

export function ownerAuthHeaders(initHeaders?: HeadersInit): Record<string, string> {
  const creds = readOwnerApiCredentials();
  const merged: Record<string, string> = {};
  if (initHeaders instanceof Headers) {
    initHeaders.forEach((value, key) => {
      merged[key] = value;
    });
  } else if (Array.isArray(initHeaders)) {
    for (const [key, value] of initHeaders) merged[key] = value;
  } else if (initHeaders) {
    Object.assign(merged, initHeaders);
  }
  if (creds.access) merged.Authorization = `Bearer ${creds.access}`;
  if (creds.companyId) merged['X-Company-Id'] = creds.companyId;
  return merged;
}

export type OwnerFetchDeps = {
  fetchImpl: typeof fetch;
  readRefreshTokens: () => AuthTokens | null;
  readCredentials: () => { access: string | null; companyId: string | null };
  persistTokens: (tokens: AuthTokens) => void;
  clearSession: () => void;
  notifyExpired: () => void;
  refreshAccessToken: typeof refreshAccessToken;
  loginHref: string;
};

export function createOwnerFetch(deps: OwnerFetchDeps) {
  let refreshInFlight: Promise<AuthTokens> | null = null;

  async function refreshOnce(): Promise<AuthTokens> {
    if (refreshInFlight) return refreshInFlight;
    refreshInFlight = (async () => {
      const current = deps.readRefreshTokens();
      if (!current?.refresh) {
        throw new OwnerSessionExpiredError(deps.loginHref);
      }
      return deps.refreshAccessToken(current.refresh, { fetchImpl: deps.fetchImpl });
    })();
    try {
      const refreshed = await refreshInFlight;
      deps.persistTokens(refreshed);
      return refreshed;
    } catch (error) {
      deps.clearSession();
      deps.notifyExpired();
      if (error instanceof OwnerSessionExpiredError) throw error;
      throw new OwnerSessionExpiredError(deps.loginHref);
    } finally {
      refreshInFlight = null;
    }
  }

  function buildHeaders(initHeaders?: HeadersInit): Record<string, string> {
    const creds = deps.readCredentials();
    const merged: Record<string, string> = {};
    if (initHeaders instanceof Headers) {
      initHeaders.forEach((value, key) => {
        merged[key] = value;
      });
    } else if (Array.isArray(initHeaders)) {
      for (const [key, value] of initHeaders) merged[key] = value;
    } else if (initHeaders) {
      Object.assign(merged, initHeaders);
    }
    if (creds.access) merged.Authorization = `Bearer ${creds.access}`;
    if (creds.companyId) merged['X-Company-Id'] = creds.companyId;
    return merged;
  }

  async function ownerFetch(path: string, init: RequestInit = {}): Promise<Response> {
    const headers = buildHeaders(init.headers);
    let response = await deps.fetchImpl(path, { ...init, headers });

    if (response.status !== 401) {
      return response;
    }

    try {
      const refreshed = await refreshOnce();
      const retryHeaders = { ...headers, Authorization: `Bearer ${refreshed.access}` };
      response = await deps.fetchImpl(path, { ...init, headers: retryHeaders });
      return response;
    } catch (error) {
      if (error instanceof OwnerSessionExpiredError) throw error;
      throw error;
    }
  }

  return { ownerFetch, refreshOnce };
}

const defaultRuntime =
  typeof window !== 'undefined'
    ? createOwnerFetch({
        fetchImpl: fetch.bind(globalThis),
        readRefreshTokens: readOwnerRefreshTokens,
        readCredentials: readOwnerApiCredentials,
        persistTokens: persistOwnerAuthTokens,
        clearSession: clearOwnerAuthSession,
        notifyExpired: notifyAuthSessionExpired,
        refreshAccessToken,
        loginHref: ownerLoginUrlWithNext(),
      })
    : null;

export async function ownerFetch(path: string, init?: RequestInit): Promise<Response> {
  if (!defaultRuntime) {
    throw new Error('ownerFetch is only available in the browser');
  }
  return defaultRuntime.ownerFetch(path, init);
}