/** Markup applied on top of domains.co.za supplier prices (per year). */
export const DOMAIN_MARKUP = 0.20;

/** Supplier registration prices from domains.co.za (ZAR per year, before markup). */
export const DOMAIN_SUPPLIER_PRICES_ZAR_PER_YEAR: Record<string, number> = {
  'co.za': 99,
  com: 269,
  online: 30,
  africa: 199,
  trade: 119,
};

const SUPPORTED_TLDS_SORTED = Object.keys(DOMAIN_SUPPLIER_PRICES_ZAR_PER_YEAR).sort(
  (a, b) => b.length - a.length
);

export function supportedDomainTlds(): string[] {
  return [...SUPPORTED_TLDS_SORTED];
}

export function roundZarCents(amount: number): number {
  return Math.round(amount * 100) / 100;
}

/** Customer-facing yearly price (supplier + markup), rounded to cents. */
export function customerDomainPriceZarPerYear(tld: string): number | null {
  const supplier = DOMAIN_SUPPLIER_PRICES_ZAR_PER_YEAR[tld];
  if (supplier === undefined) return null;
  return roundZarCents(supplier * (1 + DOMAIN_MARKUP));
}

export function formatDomainPriceZar(amount: number): string {
  return `R${amount.toFixed(2)}`;
}

export type DomainTldPriceRow = {
  tld: string;
  supplierPriceZar: number;
  customerPriceZar: number;
};

export function domainTldPriceRows(): DomainTldPriceRow[] {
  return supportedDomainTlds().map((tld) => ({
    tld,
    supplierPriceZar: DOMAIN_SUPPLIER_PRICES_ZAR_PER_YEAR[tld],
    customerPriceZar: customerDomainPriceZarPerYear(tld)!,
  }));
}