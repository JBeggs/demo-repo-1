/** Server-only: expose technical error details to onboarding clients when `true` or `1`. */
export function showDebugErrorsEnabled(): boolean {
  const v = process.env.SHOW_DEBUG_ERRORS?.trim().toLowerCase();
  return v === 'true' || v === '1';
}