import type { AuthTokens } from '@/lib/types';

const DEFAULT_API_BASE = process.env.NEXT_PUBLIC_API_URL || 'https://3pillars.pythonanywhere.com/api';

export async function refreshAccessToken(
  refresh: string,
  options?: { fetchImpl?: typeof fetch; apiBaseUrl?: string }
): Promise<AuthTokens> {
  const fetchImpl = options?.fetchImpl ?? fetch;
  const base = (options?.apiBaseUrl ?? DEFAULT_API_BASE).replace(/\/$/, '');
  const response = await fetchImpl(`${base}/auth/refresh/`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ refresh }),
  });
  if (!response.ok) {
    throw new Error(`Token refresh failed (${response.status})`);
  }
  return (await response.json()) as AuthTokens;
}