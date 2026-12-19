export const AUTH_SESSION_EXPIRED_EVENT = 'sitebuilder:auth-session-expired';

/** Fired after storefront unified sign-in persists owner tokens (AuthProvider listens). */
export const STOREFRONT_OWNER_SESSION_EVENT = 'sitebuilder:storefront-owner-session';

/** Fired after storefront role was refreshed from management-access (updates nav + owner gate). */
export const STOREFRONT_SESSION_REFRESHED = 'sitebuilder:storefront-session-refreshed';

export function notifyAuthSessionExpired(): void {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(AUTH_SESSION_EXPIRED_EVENT));
  }
}