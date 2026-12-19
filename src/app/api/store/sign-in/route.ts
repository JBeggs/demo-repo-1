import { NextResponse } from 'next/server';
import { StorefrontSignInError, storefrontSignIn } from '@/lib/server/storefront-sign-in';
import { apiRouteErrorResponse } from '@/lib/server/api-route-error-response';

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as { email?: string; password?: string };
    if (!body.email?.trim() || !body.password) {
      return NextResponse.json({ error: 'Email and password are required' }, { status: 400 });
    }
    const result = await storefrontSignIn({
      email: body.email.trim(),
      password: body.password,
    });
    return NextResponse.json(result);
  } catch (e) {
    if (e instanceof StorefrontSignInError) {
      return apiRouteErrorResponse(e, {
        status: e.status,
        code: 'store_manager_sign_in_failed',
        userMessage: e.message,
      });
    }
    return apiRouteErrorResponse(e, {
      status: 500,
      code: 'store_manager_sign_in_failed',
      userMessage: 'Login failed',
    });
  }
}