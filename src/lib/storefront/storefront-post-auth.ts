import {
  legacyBuilderProxyRedirectUrl,
  pathnameBlockedByLegacyBuilderProxy,
} from '@/lib/storefront/legacy-builder-proxy';
import type { StorefrontSignInRole } from '@/lib/storefront/storefront-role';

export function isStorefrontAuthPagePath(pathOrUrl: string): boolean {
  const path = pathOrUrl.split('?')[0] || pathOrUrl;
  return path === '/account/login' || path === '/login';
}

/** Where to send the user after sign-in or session role resolution. */
export function storefrontPostAuthDestination(input: {
  role: StorefrontSignInRole;
  next: string | null | undefined;
}): string {
  if (input.role === 'manager') {
    return storefrontManagerReturnPath(input.next);
  }
  const next = input.next;
  if (
    next &&
    next.startsWith('/') &&
    !isStorefrontAuthPagePath(next) &&
    !pathnameBlockedByLegacyBuilderProxy(next.split('?')[0])
  ) {
    return next;
  }
  return '/account';
}

/** Post-login path for store managers when `next` targets login or legacy builder routes. */
export function storefrontManagerReturnPath(next: string | null | undefined): string {
  const fallback = '/owner';
  if (!next || !next.startsWith('/')) return fallback;
  const path = next.split('?')[0];
  if (isStorefrontAuthPagePath(path)) return fallback;
  const legacyTarget = legacyBuilderProxyRedirectUrl(path);
  if (legacyTarget) {
    return legacyTarget === '/' ? fallback : legacyTarget;
  }
  return next;
}