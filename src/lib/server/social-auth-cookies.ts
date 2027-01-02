import { createHmac, timingSafeEqual } from 'node:crypto';
import { cookies } from 'next/headers';
import type { NextResponse } from 'next/server';
import type {
  SocialOAuthPendingCookie,
  SocialProviderMeta,
  SocialSessionCookie,
  SocialSessionPublic,
} from './social-auth-types';

export const SOCIAL_OAUTH_COOKIE = 'sb_social_oauth';
export const SOCIAL_SESSION_COOKIE = 'sb_social_session';

const OAUTH_TTL_MS = 10 * 60 * 1000;
const SESSION_TTL_MS = 15 * 60 * 1000;

function cookieSecret(): string | null {
  const secret = process.env.SITE_BUILDER_REGISTRATION_SECRET?.trim();
  return secret || null;
}

function sealPayload(payload: unknown): string | null {
  const secret = cookieSecret();
  if (!secret) return null;
  const body = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const sig = createHmac('sha256', secret).update(body).digest('base64url');
  return `${body}.${sig}`;
}

function unsealPayload<T>(value: string | undefined): T | null {
  const secret = cookieSecret();
  if (!secret || !value) return null;
  const dot = value.lastIndexOf('.');
  if (dot <= 0) return null;
  const body = value.slice(0, dot);
  const sig = value.slice(dot + 1);
  const expected = createHmac('sha256', secret).update(body).digest('base64url');
  try {
    const a = Buffer.from(sig);
    const b = Buffer.from(expected);
    if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
  } catch {
    return null;
  }
  try {
    return JSON.parse(Buffer.from(body, 'base64url').toString('utf8')) as T;
  } catch {
    return null;
  }
}

function appServedOverHttps(): boolean {
  if (process.env.NODE_ENV === 'production') return true;
  if (process.env.VERCEL === '1' || process.env.VERCEL_ENV) return true;
  const origin =
    process.env.NEXT_PUBLIC_APP_URL?.trim() ||
    process.env.NEXT_PUBLIC_SITE_URL?.trim() ||
    '';
  return origin.startsWith('https://');
}

/** Pending OAuth cookie must use SameSite=None on HTTPS for Apple form_post callbacks. */
export function socialOAuthPendingCookieAttributes(): {
  sameSite: 'lax' | 'none';
  secure: boolean;
} {
  if (appServedOverHttps()) {
    return { sameSite: 'none', secure: true };
  }
  return { sameSite: 'lax', secure: false };
}

function baseCookieOptions(maxAgeSec: number) {
  return {
    httpOnly: true,
    sameSite: 'lax' as const,
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: maxAgeSec,
  };
}

function oauthPendingCookieOptions(maxAgeSec: number) {
  const { sameSite, secure } = socialOAuthPendingCookieAttributes();
  return {
    httpOnly: true,
    sameSite,
    secure,
    path: '/',
    maxAge: maxAgeSec,
  };
}

export function socialAuthCookiesConfigured(): boolean {
  return Boolean(cookieSecret());
}

export function writeSocialOAuthCookie(
  response: NextResponse,
  data: Omit<SocialOAuthPendingCookie, 'exp'>
): void {
  const sealed = sealPayload({
    ...data,
    exp: Date.now() + OAUTH_TTL_MS,
  } satisfies SocialOAuthPendingCookie);
  if (!sealed) return;
  response.cookies.set(
    SOCIAL_OAUTH_COOKIE,
    sealed,
    oauthPendingCookieOptions(OAUTH_TTL_MS / 1000)
  );
}

export function clearSocialOAuthCookie(response: NextResponse): void {
  response.cookies.set(SOCIAL_OAUTH_COOKIE, '', { ...oauthPendingCookieOptions(0), maxAge: 0 });
}

export function readSocialOAuthCookie(
  raw?: string
): SocialOAuthPendingCookie | null {
  const parsed = unsealPayload<SocialOAuthPendingCookie>(raw);
  if (!parsed?.state || !parsed.provider) return null;
  if (typeof parsed.exp !== 'number' || parsed.exp < Date.now()) return null;
  return parsed;
}

export async function readSocialOAuthFromStore(): Promise<SocialOAuthPendingCookie | null> {
  const jar = await cookies();
  return readSocialOAuthCookie(jar.get(SOCIAL_OAUTH_COOKIE)?.value);
}

export function writeSocialSessionCookie(
  response: NextResponse,
  data: Omit<SocialSessionCookie, 'exp'>
): void {
  const sealed = sealPayload({
    ...data,
    exp: Date.now() + SESSION_TTL_MS,
  } satisfies SocialSessionCookie);
  if (!sealed) return;
  response.cookies.set(SOCIAL_SESSION_COOKIE, sealed, baseCookieOptions(SESSION_TTL_MS / 1000));
}

export function clearSocialSessionCookie(response: NextResponse): void {
  response.cookies.set(SOCIAL_SESSION_COOKIE, '', { ...baseCookieOptions(0), maxAge: 0 });
}

export function readSocialSessionCookie(raw?: string): SocialSessionCookie | null {
  const parsed = unsealPayload<SocialSessionCookie>(raw);
  if (!parsed?.social_proof_token || !parsed.email) return null;
  if (typeof parsed.exp !== 'number' || parsed.exp < Date.now()) return null;
  return parsed;
}

export async function readSocialSessionFromStore(): Promise<SocialSessionCookie | null> {
  const jar = await cookies();
  return readSocialSessionCookie(jar.get(SOCIAL_SESSION_COOKIE)?.value);
}

export function socialSessionToPublic(session: SocialSessionCookie): SocialSessionPublic {
  return {
    provider: session.provider,
    provider_name: session.provider_name,
    first_name: session.first_name,
    last_name: session.last_name,
    email: session.email,
    email_exists: session.email_exists,
    has_proof: true,
  };
}

export function buildProviderAuthorizeUrl(
  provider: SocialProviderMeta,
  redirectUri: string,
  state: string,
  codeChallenge?: string
): string {
  const url = new URL(provider.authorize_url);
  url.searchParams.set('client_id', provider.client_id);
  url.searchParams.set('redirect_uri', redirectUri);
  url.searchParams.set('response_type', 'code');
  url.searchParams.set('state', state);
  if (provider.scope) url.searchParams.set('scope', provider.scope);
  if (codeChallenge) {
    url.searchParams.set('code_challenge', codeChallenge);
    url.searchParams.set('code_challenge_method', 'S256');
  }
  return url.toString();
}