import { assertCanMutateSite } from './onboarding-guard';
import { assertCanPublish } from './publish-auth';
import type { PublishCompany } from './publish-auth';

/** Owner auth for reset routes after site-config is cleared (configured: false). */
export async function assertOwnerForSiteReset(request: Request): Promise<{
  companyId: string;
  accessToken: string;
  company: PublishCompany;
}> {
  const guard = await assertCanMutateSite(request);
  if (guard.owner) {
    return guard.owner;
  }
  return assertCanPublish(request);
}