import { NextResponse } from 'next/server';
import {
  OWNER_SIGN_IN_REQUIRED_CODE,
  resolveOnboardingLaunchMode,
  WRONG_ACCOUNT_LAUNCH_CODE,
} from '@/lib/server/onboarding-launch-mode';
import { PublishAuthError } from '@/lib/server/publish-auth';
import { attachOnboardingResponseMeta } from '@/lib/server/onboarding-api-response';

export async function GET(request: Request) {
  try {
    const launchMode = await resolveOnboardingLaunchMode(request);
    const code =
      launchMode.mode === 'wrong_account'
        ? WRONG_ACCOUNT_LAUNCH_CODE
        : launchMode.mode === 'owner_sign_in_required'
          ? OWNER_SIGN_IN_REQUIRED_CODE
          : undefined;
    return NextResponse.json(attachOnboardingResponseMeta({ launchMode: launchMode.mode, code }));
  } catch (err) {
    if (err instanceof PublishAuthError) {
      return NextResponse.json(
        attachOnboardingResponseMeta({
          launchMode: 'wrong_account',
          code: WRONG_ACCOUNT_LAUNCH_CODE,
        }),
        { status: 200 }
      );
    }
    const message = err instanceof Error ? err.message : 'Could not resolve launch mode';
    return NextResponse.json(
      attachOnboardingResponseMeta(
        { error: message },
        { httpStatus: 500, code: 'launch_mode_failed' },
        err
      ),
      { status: 500 }
    );
  }
}