/** Store management hubs — no storefront product search in chrome. */
export function isStorefrontManagerHubPath(pathname: string): boolean {
  const path = pathname.split('?')[0] || '/';
  if (path === '/owner' || path.startsWith('/owner/')) return true;
  if (path === '/products' || path.startsWith('/products/')) return true;
  if (path === '/settings' || path.startsWith('/settings/')) return true;
  return false;
}