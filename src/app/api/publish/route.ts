import { NextResponse } from 'next/server';
import { assertCanMutateSite } from '@/lib/server/onboarding-guard';
import { PublishAuthError } from '@/lib/server/publish-auth';
import { ownerRouteErrorResponse } from '@/lib/server/owner-route-response';

/** Legacy publish endpoint forwards to owner re-publish flow. */
export async function POST(request: Request) {
  try {
    const guard = await assertCanMutateSite(request);
    if (guard.isFirstSetup) {
      const confirmUrl = new URL('/api/onboarding/confirm', request.url);
      const post = new Request(confirmUrl, {
        method: 'POST',
        headers: request.headers,
        body: await request.text(),
      });
      const { POST } = await import('../onboarding/confirm/route');
      return POST(post);
    }
    if (!guard.owner) {
      return NextResponse.json(
        {
          error:
            "You're signed in as a different account. Sign out to launch this site as its owner.",
          code: 'wrong_account_signed_in',
        },
        { status: 403 }
      );
    }
    const body = await request.json();
    const confirmUrl = new URL('/api/onboarding/confirm', request.url);
    const patched = new Request(confirmUrl, {
      method: 'PATCH',
      headers: request.headers,
      body: JSON.stringify(body),
    });
    const { PATCH } = await import('../onboarding/confirm/route');
    return PATCH(patched);
  } catch (err) {
    if (err instanceof PublishAuthError) {
      return ownerRouteErrorResponse(err, {
        status: err.status,
        code: 'publish_auth_failed',
        userMessage: err.message,
      });
    }
    return ownerRouteErrorResponse(err, {
      status: 500,
      code: 'publish_failed',
      userMessage: 'Publish failed',
    });
  }
}