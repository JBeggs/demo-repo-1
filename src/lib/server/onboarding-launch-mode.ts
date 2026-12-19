import {
  OWNER_SIGN_IN_REQUIRED_CODE,
  WRONG_ACCOUNT_LAUNCH_CODE,
  type OnboardingLaunchModeKind,
} from '@/lib/onboarding/onboarding-launch-client';
import { loadSiteConfigFromDisk } from './load-site-config';
import { assertCanPublish, PublishAuthError } from './publish-auth';

export { OWNER_SIGN_IN_REQUIRED_CODE, WRONG_ACCOUNT_LAUNCH_CODE };

export type OnboardingLaunchMode = { mode: OnboardingLaunchModeKind };

export async function resolveOnboardingLaunchMode(request: Request): Promise<OnboardingLaunchMode> {
  const config = await loadSiteConfigFromDisk();
  if (!config) {
    return { mode: 'first_setup' };
  }

  const authorization = request.headers.get('authorization');
  const companyId = request.headers.get('x-company-id');
  const hasSession =
    Boolean(authorization?.startsWith('Bearer ')) && Boolean(companyId);

  if (!hasSession) {
    return { mode: 'owner_sign_in_required' };
  }

  try {
    const owner = await assertCanPublish(request);
    if (owner.companyId !== config.companyId) {
      return { mode: 'wrong_account' };
    }
    return { mode: 'owner_republish' };
  } catch (err) {
    if (err instanceof PublishAuthError) {
      return { mode: 'wrong_account' };
    }
    throw err;
  }
}