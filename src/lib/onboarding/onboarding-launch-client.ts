export type OnboardingLaunchModeKind =
  | 'first_setup'
  | 'owner_republish'
  | 'wrong_account'
  | 'owner_sign_in_required';

export const WRONG_ACCOUNT_LAUNCH_CODE = 'wrong_account_signed_in' as const;
export const OWNER_SIGN_IN_REQUIRED_CODE = 'owner_sign_in_required' as const;

export function onboardingLaunchRequestPlan(
  launchMode: OnboardingLaunchModeKind,
  hasStoredSession: boolean
): {
  method: 'POST' | 'PATCH';
  attachSessionHeaders: boolean;
  blocked: boolean;
  errorCode?: string;
} {
  if (launchMode === 'wrong_account') {
    return {
      method: 'POST',
      attachSessionHeaders: false,
      blocked: true,
      errorCode: WRONG_ACCOUNT_LAUNCH_CODE,
    };
  }
  if (launchMode === 'owner_sign_in_required') {
    return {
      method: 'PATCH',
      attachSessionHeaders: false,
      blocked: true,
      errorCode: OWNER_SIGN_IN_REQUIRED_CODE,
    };
  }
  if (launchMode === 'first_setup') {
    return {
      method: 'POST',
      attachSessionHeaders: false,
      blocked: false,
    };
  }
  return {
    method: 'PATCH',
    attachSessionHeaders: hasStoredSession,
    blocked: !hasStoredSession,
    errorCode: hasStoredSession ? undefined : OWNER_SIGN_IN_REQUIRED_CODE,
  };
}