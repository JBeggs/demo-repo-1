import {
  customerDomainPriceZarPerYear,
  DOMAIN_MARKUP,
  DOMAIN_SUPPLIER_PRICES_ZAR_PER_YEAR,
  supportedDomainTlds,
} from '@/config/domain-pricing';

export type CustomDomainQuote = {
  domain: string;
  tld: string;
  supplierPriceZar: number;
  markup: number;
  priceZar: number;
};

export type CustomDomainQuoteError = 'empty' | 'invalid_host' | 'unsupported_tld';

const HOST_RE = /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)+$/i;

export function normalizeDomainInput(raw: string): string {
  return raw
    .trim()
    .replace(/^https?:\/\//i, '')
    .split('/')[0]
    .replace(/\.$/, '')
    .toLowerCase();
}

export function detectDomainTld(host: string): string | null {
  const lower = host.toLowerCase();
  for (const tld of supportedDomainTlds()) {
    const suffix = `.${tld}`;
    if (!lower.endsWith(suffix)) continue;
    const prefix = lower.slice(0, -suffix.length);
    if (!prefix || prefix.endsWith('.')) continue;
    return tld;
  }
  return null;
}

export function quoteCustomDomain(
  rawInput: string
): { ok: true; quote: CustomDomainQuote } | { ok: false; error: CustomDomainQuoteError } {
  const domain = normalizeDomainInput(rawInput);
  if (!domain) return { ok: false, error: 'empty' };
  if (!HOST_RE.test(domain)) return { ok: false, error: 'invalid_host' };
  const tld = detectDomainTld(domain);
  if (!tld) return { ok: false, error: 'unsupported_tld' };
  const supplierPriceZar = DOMAIN_SUPPLIER_PRICES_ZAR_PER_YEAR[tld];
  const priceZar = customerDomainPriceZarPerYear(tld);
  if (priceZar === null) return { ok: false, error: 'unsupported_tld' };
  return {
    ok: true,
    quote: {
      domain,
      tld,
      supplierPriceZar,
      markup: DOMAIN_MARKUP,
      priceZar,
    },
  };
}

export function applyCustomDomainQuoteToState(
  state: import('./types').OnboardingState,
  quote: CustomDomainQuote | null
): import('./types').OnboardingState {
  if (!quote) {
    return {
      ...state,
      requestedCustomDomain: undefined,
      customDomainTld: undefined,
      customDomainSupplierPriceZar: undefined,
      customDomainMarkup: undefined,
      customDomainPriceZar: undefined,
    };
  }
  return {
    ...state,
    requestedCustomDomain: quote.domain,
    customDomainTld: quote.tld,
    customDomainSupplierPriceZar: quote.supplierPriceZar,
    customDomainMarkup: quote.markup,
    customDomainPriceZar: quote.priceZar,
  };
}