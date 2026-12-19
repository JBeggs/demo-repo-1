import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { legacyBuilderProxyRedirectUrl } from '@/lib/storefront/legacy-builder-proxy';

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const target = legacyBuilderProxyRedirectUrl(pathname);

  if (target) {
    return NextResponse.redirect(new URL(target, request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico|api).*)'],
};