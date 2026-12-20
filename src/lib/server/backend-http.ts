export const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL || 'https://3pillars.pythonanywhere.com/api';

/** Tenant company context for an authenticated owner/manager (401 without token, not 404). */
export const BACKEND_COMPANY_CURRENT_PATH = '/companies/current/';

/** Shopper profile for the current tenant (401 without token; 403 for company owners). */
export const BACKEND_CUSTOMER_ME_PATH = '/v1/customers/me/';

export function backendHttpErrorMessage(status: number, path: string): string {
  return `Backend returned ${status} for ${path}.`;
}

/** Parses `Backend returned {status} for …` owner-facing messages (before any `: detail` suffix). */
export function httpStatusFromBackendErrorMessage(message: string): number {
  const match = /^Backend returned (\d{3}) for /.exec(message);
  if (!match) return 502;
  const status = Number(match[1]);
  return status >= 400 && status < 600 ? status : 502;
}

export function unwrapBackendData<T>(payload: unknown): T {
  if (payload && typeof payload === 'object' && 'data' in payload) {
    return (payload as { data: T }).data;
  }
  return payload as T;
}

export function isHtmlResponseBody(text: string): boolean {
  const trimmed = text.trim().toLowerCase();
  return trimmed.startsWith('<!doctype html') || trimmed.startsWith('<html');
}

export async function readBackendErrorMessage(
  res: Response,
  path: string
): Promise<string> {
  if (!res.ok) {
    const text = await res.text().catch(() => '');
    if (text && !isHtmlResponseBody(text)) {
      try {
        const json = JSON.parse(text) as { detail?: string; error?: string };
        if (typeof json.detail === 'string' && json.detail.trim()) {
          return `Backend returned ${res.status} for ${path}: ${json.detail}`;
        }
        if (typeof json.error === 'string' && json.error.trim()) {
          return `Backend returned ${res.status} for ${path}: ${json.error}`;
        }
      } catch {
        if (text.length <= 200) {
          return `Backend returned ${res.status} for ${path}: ${text}`;
        }
      }
    }
    return backendHttpErrorMessage(res.status, path);
  }
  return backendHttpErrorMessage(res.status, path);
}

export async function backendAuthedFetch(
  path: string,
  accessToken: string,
  companyId?: string | null,
  init: RequestInit = {}
): Promise<Response> {
  const headers: Record<string, string> = {
    ...(init.headers as Record<string, string>),
    Authorization: `Bearer ${accessToken}`,
  };
  if (companyId) headers['X-Company-Id'] = companyId;
  return fetch(`${API_BASE_URL}${path}`, { ...init, headers });
}