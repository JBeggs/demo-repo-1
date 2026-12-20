import type { Profile } from './types';

type ManageRole = Profile['role'];

export function userCanManageCompany(
  isCompanyOwner: boolean,
  profileRole: ManageRole | string | null | undefined
): boolean {
  if (isCompanyOwner) return true;
  if (!profileRole) return false;
  return profileRole === 'business_owner' || profileRole === 'admin';
}