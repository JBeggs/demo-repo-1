import { NextResponse } from 'next/server';
import { serverSocialProviders } from '@/lib/server/backend-server';
import {
  buildProviderAuthorizeUrl,
  socialAuthCookiesConfigured,
  writeSocialOAuthCookie,
} from '@/lib/server/social-auth-cookies';
import { createOAuthState, createPkcePair, socialProviderUsesPkce } from '@/lib/server/social-auth-pkce';
import { isSocialProviderId } from '@/lib/server/social-auth-types';
export async function GET(request: Request) {
  const url = new URL(request.url);
  const providerId = url.searchParams.get('provider')?.trim() || '';
  if (!isSocialProviderId(providerId)) {
    return NextResponse.json({ error: 'Unknown social provider.' }, { status: 400 });
  }
  if (!socialAuthCookiesConfigured()) {
    const msg = 'Social sign-in is not configured on this site builder instance.';
    return NextResponse.redirect(new URL(`/?social_auth_error=${encodeURIComponent(msg)}`, url.origin));
  }

  const { providers } = await serverSocialProviders();
  const provider = providers.find((p) => p.id === providerId);
  if (!provider) {
    const msg = 'That sign-in provider is not available right now.';
    return NextResponse.redirect(new URL(`/?social_auth_error=${encodeURIComponent(msg)}`, url.origin));
  }

  const state = createOAuthState();
  let codeVerifier: string | undefined;
  let codeChallenge: string | undefined;
  if (socialProviderUsesPkce(providerId)) {
    const pkce = createPkcePair();
    codeVerifier = pkce.code_verifier;
    codeChallenge = pkce.code_challenge;
  }

  const redirectUri = `${url.origin}/api/auth/social/callback`;
  const authorizeUrl = buildProviderAuthorizeUrl(provider, redirectUri, state, codeChallenge);
  const response = NextResponse.redirect(authorizeUrl);
  writeSocialOAuthCookie(response, {
    state,
    provider: providerId,
    code_verifier: codeVerifier,
  });
  return response;
}