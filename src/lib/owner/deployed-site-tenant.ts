/** Launched deployment tenant from baked site-config (not the login JWT default). */
export type DeployedSiteTenant = {
  companyId: string;
  companySlug: string;
};

export function readDeployedSiteTenantFromDom(): DeployedSiteTenant | null {
  if (typeof document === 'undefined') return null;
  const root = document.documentElement;
  const companyId = root.dataset.deployedCompanyId?.trim();
  const companySlug = root.dataset.deployedCompanySlug?.trim();
  if (!companyId || !companySlug) return null;
  return { companyId, companySlug };
}