const OWNER_LAUNCH_SESSION_KEY = 'onboarding_owner_launch_session';

export type OwnerLaunchSession = {
  email: string;
  accessToken: string;
  refreshToken?: string;
  backendCompanyId: string;
};

export function saveOwnerLaunchSession(session: OwnerLaunchSession): void {
  if (typeof window === 'undefined') return;
  try {
    sessionStorage.setItem(OWNER_LAUNCH_SESSION_KEY, JSON.stringify(session));
  } catch {
    // sessionStorage blocked — caller still has React state for this tab
  }
}

export function loadOwnerLaunchSession(email?: string): OwnerLaunchSession | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = sessionStorage.getItem(OWNER_LAUNCH_SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as OwnerLaunchSession;
    if (!parsed.accessToken || !parsed.backendCompanyId) return null;
    if (email && parsed.email && parsed.email !== email.trim()) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function clearOwnerLaunchSession(): void {
  if (typeof window === 'undefined') return;
  sessionStorage.removeItem(OWNER_LAUNCH_SESSION_KEY);
}

export function mergeOwnerLaunchSessionIntoState<T extends { email?: string; accessToken?: string; refreshToken?: string; backendCompanyId?: string }>(
  state: T
): T {
  const stored = loadOwnerLaunchSession(state.email);
  if (!stored) return state;
  return {
    ...state,
    accessToken: state.accessToken || stored.accessToken,
    refreshToken: state.refreshToken || stored.refreshToken,
    backendCompanyId: state.backendCompanyId || stored.backendCompanyId,
  };
}