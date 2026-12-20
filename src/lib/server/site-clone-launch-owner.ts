import { assertCanMutateSite } from './onboarding-guard';
import { assertVerifiedOwnerBearer, type PublishCompany } from './publish-auth';

export type SiteCloneLaunchOwner = {
  companyId: string;
  accessToken: string;
  company: PublishCompany;
};

export async function resolveSiteCloneLaunchOwner(
  request: Request
): Promise<SiteCloneLaunchOwner | null> {
  const guard = await assertCanMutateSite(request);
  if (guard.owner) {
    return guard.owner;
  }
  if (guard.isFirstSetup) {
    return assertVerifiedOwnerBearer(request);
  }
  return null;
}