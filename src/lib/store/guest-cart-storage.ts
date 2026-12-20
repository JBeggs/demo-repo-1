const PREFIX = 'store_guest_cart_token_';

export function getGuestCartToken(companyId: string): string | null {
  if (typeof window === 'undefined' || !companyId) return null;
  try {
    return localStorage.getItem(`${PREFIX}${companyId}`);
  } catch {
    return null;
  }
}

export function setGuestCartToken(companyId: string, token: string): void {
  if (typeof window === 'undefined' || !companyId) return;
  localStorage.setItem(`${PREFIX}${companyId}`, token);
}

export function clearGuestCartToken(companyId: string): void {
  if (typeof window === 'undefined' || !companyId) return;
  localStorage.removeItem(`${PREFIX}${companyId}`);
}