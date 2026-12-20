export type StorefrontOwnerPageAccess =
  | 'loading'
  | 'sign_in'
  | 'denied'
  | 'allowed';

export const STOREFRONT_OWNER_ACCESS_DENIED_MESSAGE =
  "This account can't manage this store. Sign in with an owner or admin account that has access to this site.";

export function resolveStorefrontOwnerPageAccess(input: {
  authLoading: boolean;
  isAuthenticated: boolean;
  canManage: boolean;
}): StorefrontOwnerPageAccess {
  if (input.authLoading) return 'loading';
  if (!input.isAuthenticated) return 'sign_in';
  if (!input.canManage) return 'denied';
  return 'allowed';
}