/** Public site origin for checkout return URLs (no trailing slash). */
export function sitePublicOriginFromRequest(request: Request): string {
  const forwardedHost = request.headers.get('x-forwarded-host');
  const host =
    forwardedHost?.split(',')[0]?.trim() || request.headers.get('host')?.trim() || '';
  if (host) {
    const forwardedProto = request.headers.get('x-forwarded-proto');
    const proto =
      forwardedProto?.split(',')[0]?.trim() ||
      (host.includes('localhost') || host.startsWith('127.0.0.1') ? 'http' : 'https');
    return `${proto}://${host}`.replace(/\/$/, '');
  }
  const configured = process.env.NEXT_PUBLIC_SITE_URL?.trim().replace(/\/$/, '');
  if (configured) return configured;
  return 'http://localhost:3000';
}