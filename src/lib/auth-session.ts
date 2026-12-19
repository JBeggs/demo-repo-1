const AUTH_SESSION_KEY = 'auth_session_meta';

export interface AuthSessionMeta {
  isCompanyOwner: boolean;
  profileRole: string | null;
  isStaff?: boolean;
  isSuperuser?: boolean;
}

export function storeAuthSessionMeta(meta: AuthSessionMeta): void {
  if (typeof window === 'undefined') return;
  localStorage.setItem(AUTH_SESSION_KEY, JSON.stringify(meta));
}

export function getAuthSessionMeta(): AuthSessionMeta | null {
  if (typeof window === 'undefined') return null;
  const raw = localStorage.getItem(AUTH_SESSION_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as AuthSessionMeta;
  } catch {
    return null;
  }
}

export function clearAuthSessionMeta(): void {
  if (typeof window === 'undefined') return;
  localStorage.removeItem(AUTH_SESSION_KEY);
}