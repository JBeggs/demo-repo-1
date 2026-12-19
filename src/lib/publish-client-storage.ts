/** Browser-only token helpers for publish API routes (no localStorage in server bundle). */

export function getStoredTokens(): { access: string; refresh?: string } | null {
  if (typeof window === 'undefined') return null;
  const stored = localStorage.getItem('auth_tokens');
  if (!stored) return null;
  try {
    return JSON.parse(stored) as { access: string; refresh?: string };
  } catch {
    return null;
  }
}

export function getStoredCompanyId(): string | null {
  if (typeof window === 'undefined') return null;
  return localStorage.getItem('company_id');
}