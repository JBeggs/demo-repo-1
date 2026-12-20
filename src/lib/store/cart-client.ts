import { getCustomerTokens } from '@/lib/customer-auth/storage';
import { getGuestCartToken, setGuestCartToken } from '@/lib/store/guest-cart-storage';

let tenantCache: { companyId: string; companySlug: string } | null = null;

export async function getStoreTenant(): Promise<{ companyId: string; companySlug: string }> {
  if (tenantCache) return tenantCache;
  const res = await fetch('/api/store/commerce-settings');
  const data = await res.json();
  if (!res.ok || !data.companyId) {
    throw new Error('Store is not configured');
  }
  tenantCache = { companyId: data.companyId, companySlug: data.companySlug };
  return tenantCache;
}

export async function ensureGuestCartTokenOnClient(): Promise<string> {
  const tenant = await getStoreTenant();
  const existing = getGuestCartToken(tenant.companyId);
  if (existing) return existing;
  const res = await fetch('/api/store/cart/session', { method: 'POST' });
  const data = await res.json();
  if (!res.ok || !data.guest_cart_token) {
    throw new Error(data.error || 'Could not start cart');
  }
  setGuestCartToken(tenant.companyId, data.guest_cart_token);
  return data.guest_cart_token;
}

export async function cartFetch(input: string, init: RequestInit = {}): Promise<Response> {
  const guestToken = await ensureGuestCartTokenOnClient();
  const headers = new Headers(init.headers);
  headers.set('X-Guest-Cart-Token', guestToken);
  const customer = getCustomerTokens();
  if (customer?.access) {
    headers.set('Authorization', `Bearer ${customer.access}`);
  }
  if (init.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }
  return fetch(input, { ...init, headers });
}