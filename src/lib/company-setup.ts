import type { Company } from './types';

const DEFAULT_BRAND = '#3B82F6';

export function isCompanySetupComplete(company: Company | null | undefined): boolean {
  if (!company) return false;

  const hasLogo = Boolean(company.logo_url || company.logo?.file_url);
  const brand = company.brand_color;
  const hasBrand =
    Boolean(brand) && brand!.toUpperCase() !== DEFAULT_BRAND.toUpperCase();
  const hasDescription = Boolean(company.description?.trim());
  const hasAddress = Boolean(company.address_street?.trim());
  const hasPhone = Boolean(company.phone?.trim());

  return hasLogo || hasBrand || hasDescription || hasAddress || hasPhone;
}