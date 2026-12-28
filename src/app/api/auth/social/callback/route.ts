import { NextResponse } from 'next/server';
import { serverSocialProviders, serverSocialVerify } from '@/lib/server/backend-server';
import { BackendApiError } from '@/lib/server/backend-api-error';
import {
  clearSocialOAuthCookie,
  readSocialOAuthFromStore,
  writeSocialSessionCookie,
} from '@/lib/server/social-auth-cookies';
import { showDebugErrorsEnabled } from '@/lib/server/show-debug-errors';

function redirectSocialError(origin: string, message: string, debug?: string) {
  const params = new URLSearchParams({ social_auth_error: message });
  if (debug && showDebugErrorsEnabled()) params.set('social_auth_debug', debug);
  return NextResponse.redirect(new URL(`/?${params.toString()}`, origin));
}

async function handleCallback(request: Request) {
  const origin = new URL(request.url).origin;
  const pending = await readSocialOAuthFromStore();
  if (!pending) {
    return redirectSocialError(origin, 'Social sign-in expired. Please try again.');
  }

  let state = '';
  let code = '';
  let appleUser: { first_name?: string; last_name?: string } | undefined;

  if (request.method === 'POST') {
    const form = await request.formData();
    state = String(form.get('state') || '');
    code = String(form.get('code') || '');
    const userRaw = form.get('user');
    if (typeof userRaw === 'string' && userRaw.trim()) {
      try {
        const parsed = JSON.parse(userRaw) as {
          name?: { firstName?: string; lastName?: string };
        };
        appleUser = {
          first_name: parsed.name?.firstName,
          last_name: parsed.name?.lastName,
        };
      } catch {
        // ignore malformed Apple user payload
      }
    }
  } else {
    const url = new URL(request.url);
    state = url.searchParams.get('state') || '';
    code = url.searchParams.get('code') || '';
    const err = url.searchParams.get('error');
    if (err) {
      console.error('[social/callback] provider error', err, url.searchParams.get('error_description'));
      const msg = 'Social sign-in was cancelled or denied.';
      const debug = [err, url.searchParams.get('error_description')].filter(Boolean).join(' — ');
      return redirectSocialError(origin, msg, debug || undefined);
    }
  }

  if (!state || state !== pending.state) {
    console.error('[social/callback] state mismatch');
    return redirectSocialError(origin, 'Social sign-in could not be verified. Please try again.');
  }
  if (!code) {
    return redirectSocialError(origin, 'Social sign-in did not return an authorization code.');
  }

  const redirectUri = `${origin}/api/auth/social/callback`;
  try {
    const verified = await serverSocialVerify({
      provider: pending.provider,
      code,
      redirect_uri: redirectUri,
      code_verifier: pending.code_verifier,
      user: appleUser,
    });
    const { providers } = await serverSocialProviders();
    const providerMeta = providers.find((p) => p.id === verified.provider);
    const response = NextResponse.redirect(new URL('/?social_auth=ok', origin));
    clearSocialOAuthCookie(response);
    writeSocialSessionCookie(response, {
      provider: verified.provider,
      provider_name: providerMeta?.name || verified.provider,
      email: verified.email,
      email_verified: verified.email_verified,
      first_name: verified.first_name,
      last_name: verified.last_name,
      email_exists: verified.email_exists,
      social_proof_token: verified.social_proof_token,
    });
    return response;
  } catch (err) {
    const msg =
      err instanceof BackendApiError
        ? err.userMessage
        : 'Social sign-in failed. Please try again or use your email.';
    const debug =
      err instanceof BackendApiError
        ? JSON.stringify(err.upstream ?? { code: err.code, data: err.data })
        : err instanceof Error
          ? err.message
          : String(err);
    console.error('[social/callback] verify failed', debug);
    const response = redirectSocialError(origin, msg, debug);
    clearSocialOAuthCookie(response);
    return response;
  }
}

export async function GET(request: Request) {
  return handleCallback(request);
}

export async function POST(request: Request) {
  return handleCallback(request);
}