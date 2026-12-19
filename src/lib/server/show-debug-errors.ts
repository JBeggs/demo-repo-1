/** Server-only: expose technical error details to onboarding clients when `true`. */
export function showDebugErrorsEnabled(): boolean {
  return process.env.SHOW_DEBUG_ERRORS === 'true';
}