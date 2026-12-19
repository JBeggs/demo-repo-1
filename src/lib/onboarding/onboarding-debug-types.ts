import type { OnboardingLaunchDiagnosticsFlags } from './onboarding-launch-diagnostics';

export type OnboardingClientDebugError = {
  /** HTTP status on our onboarding API route (e.g. POST /api/onboarding/confirm). */
  httpStatus?: number;
  code?: string;
  /** Short technical note — never the long friendly `error` copy. */
  message?: string;
  /** Where the failure happened (account_setup, publish, …). */
  step?: string;
  upstreamMethod?: string;
  upstreamPath?: string;
  /** HTTP status returned by 3Pillars (or mock backend). */
  upstreamHttpStatus?: number;
  upstreamBody?: string;
  /** Launch path presence flags (no secret values). */
  launchDiagnostics?: OnboardingLaunchDiagnosticsFlags;
};

export type OnboardingApiMeta = {
  showDebugErrors?: boolean;
  debugError?: OnboardingClientDebugError;
};