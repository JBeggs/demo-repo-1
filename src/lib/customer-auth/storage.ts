import type { CustomerSavedAddress, CustomerSession } from './types';

const TOKENS_KEY = 'store_customer_tokens';
const SESSION_KEY = 'store_customer_session';
const ADDRESS_KEY = 'store_customer_address';

export function getCustomerTokens(): { access: string; refresh: string } | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = localStorage.getItem(TOKENS_KEY);
    return raw ? (JSON.parse(raw) as { access: string; refresh: string }) : null;
  } catch {
    return null;
  }
}

export function setCustomerSession(session: CustomerSession): void {
  if (typeof window === 'undefined') return;
  localStorage.setItem(TOKENS_KEY, JSON.stringify({ access: session.access, refresh: session.refresh }));
  localStorage.setItem(SESSION_KEY, JSON.stringify(session));
}

export function getCustomerSession(): CustomerSession | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    return raw ? (JSON.parse(raw) as CustomerSession) : null;
  } catch {
    return null;
  }
}

export function clearCustomerSession(): void {
  if (typeof window === 'undefined') return;
  localStorage.removeItem(TOKENS_KEY);
  localStorage.removeItem(SESSION_KEY);
}

export function getSavedAddress(email: string): CustomerSavedAddress | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = localStorage.getItem(`${ADDRESS_KEY}:${email}`);
    return raw ? (JSON.parse(raw) as CustomerSavedAddress) : null;
  } catch {
    return null;
  }
}

export function setSavedAddress(email: string, address: CustomerSavedAddress): void {
  if (typeof window === 'undefined') return;
  localStorage.setItem(`${ADDRESS_KEY}:${email}`, JSON.stringify(address));
}