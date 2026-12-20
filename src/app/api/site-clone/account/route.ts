/**
 * POST /api/site-clone/account
 *
 * Creates or signs in the onboarding owner during clone-a-site (unconfigured repo).
 * Does not commit or modify site-config.json.
 */

import { NextResponse } from 'next/server';
import { assertCanMutateSite } from '@/lib/server/onboarding-guard';
import { emptyOnboardingState } from '@/lib/onboarding/types';
import { authenticateOnboardingOwner } from '@/lib/server/onboarding-auth';
import { BackendApiError } from '@/lib/server/backend-api-error';
import { ownerRouteErrorResponse } from '@/lib/server/owner-route-response';

export async function POST(request: Request) {
  try {
    const guard = await assertCanMutateSite(request);
    if (!guard.isFirstSetup) {
      return NextResponse.json(
        { error: 'Site clone account setup is only available before the site is configured.' },
        { status: 403 }
      );
    }

    const body = (await request.json().catch(() => ({}))) as {
      email?: string;
      password?: string;
      companyName?: string;
      contactEmail?: string;
      firstName?: string;
      lastName?: string;
    };

    const email = body.email?.trim();
    const password = body.password;
    if (!email || !password) {
      return NextResponse.json(
        { error: 'Account email and password are required.' },
        { status: 400 }
      );
    }
    if (!body.companyName?.trim()) {
      return NextResponse.json({ error: 'Business name is required.' }, { status: 400 });
    }

    const owner = await authenticateOnboardingOwner({
      ...emptyOnboardingState(),
      email,
      password,
      companyName: body.companyName.trim(),
      contactEmail: (body.contactEmail?.trim() || email).trim(),
      firstName: body.firstName?.trim(),
      lastName: body.lastName?.trim(),
    });

    return NextResponse.json({
      email,
      accessToken: owner.accessToken,
      refreshToken: owner.refreshToken,
      companyId: owner.companyId,
      companySlug: owner.company.slug,
      resumed: owner.resumed,
      emailVerificationPending: owner.emailVerificationPending ?? false,
    });
  } catch (err) {
    if (err instanceof BackendApiError) {
      return ownerRouteErrorResponse(err, {
        status: err.status,
        code: err.code,
        userMessage: err.userMessage,
      });
    }
    return ownerRouteErrorResponse(err, {
      status: 500,
      code: 'site_clone_account_failed',
      userMessage: 'Could not create or sign in to your owner account.',
    });
  }
}