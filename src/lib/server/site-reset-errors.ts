export const SITE_RESET_OWNER_ONLY_USER_MESSAGE =
  'Only the shop owner can request a reset.';

export function siteResetUserFacingError(status: number, backendError: string): string {
  if (status === 403) {
    return SITE_RESET_OWNER_ONLY_USER_MESSAGE;
  }
  return backendError;
}
