import type { AiPlanId } from '@/config/ai-allowances';
import { isValidPlanId } from '@/lib/server/ai-usage-types';
import { loadSiteConfigFromDisk } from './load-site-config';
import { serverListProducts } from './backend-server';

export async function billingPlanIdForOwnerCatalog(): Promise<AiPlanId> {
  const config = await loadSiteConfigFromDisk();
  const raw = config?.billingPlanId ?? 'free';
  return isValidPlanId(raw) ? raw : 'free';
}

export async function ownerProductCount(
  accessToken: string,
  companyId: string
): Promise<number> {
  const list = await serverListProducts(accessToken, companyId);
  return list.length;
}