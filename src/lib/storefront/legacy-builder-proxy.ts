/** Legacy builder paths remapped by `src/proxy.ts` on configured storefront tenants. */
export const LEGACY_BUILDER_HOME_REDIRECT_PREFIXES = [
  '/wizard',
  '/composer',
  '/calendar',
  '/preview',
] as const;

const DASHBOARD_PREFIX = '/dashboard';
const SETTINGS_PATH = '/settings';

/** Destination for legacy paths, or `null` when the proxy should pass through. */
export function legacyBuilderProxyRedirectUrl(pathname: string): string | null {
  const path = pathname.split('?')[0] || pathname;

  if (path === DASHBOARD_PREFIX || path.startsWith(`${DASHBOARD_PREFIX}/`)) {
    return '/owner';
  }
  if (path === SETTINGS_PATH || path.startsWith(`${SETTINGS_PATH}/`)) {
    return '/owner?tab=settings';
  }
  if (
    LEGACY_BUILDER_HOME_REDIRECT_PREFIXES.some((p) => path === p || path.startsWith(`${p}/`))
  ) {
    return '/';
  }
  return null;
}

export function pathnameBlockedByLegacyBuilderProxy(pathname: string): boolean {
  return legacyBuilderProxyRedirectUrl(pathname) !== null;
}

export { storefrontManagerReturnPath } from '@/lib/storefront/storefront-post-auth';