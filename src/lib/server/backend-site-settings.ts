import { BackendApiError } from './backend-api-error';
import {
  backendAuthedFetch,
  backendHttpErrorMessage,
  httpStatusFromBackendErrorMessage,
  readBackendErrorMessage,
} from './backend-http';
import { mockApiEnabled, mockBackend } from './mock-backend';
import {
  parseSiteConfigOwnerOverlay,
  SITE_BUILDER_OWNER_OVERLAY_SETTING_KEY,
  type SiteConfigOwnerOverlay,
} from '@/lib/site-config-owner-overlay';

export const BACKEND_NEWS_SITE_SETTINGS_PATH = '/news/site-settings/';

type SiteSettingRow = {
  id: string;
  key: string;
  value: string;
  type: string;
  is_public?: boolean;
};

type PaginatedSiteSettings = {
  results: SiteSettingRow[];
};

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'https://3pillars.pythonanywhere.com/api';

function parseJsonSettingValue(raw: string): unknown {
  try {
    return JSON.parse(raw) as unknown;
  } catch {
    return null;
  }
}

async function listSiteSettingsRows(
  companyId: string,
  accessToken?: string
): Promise<SiteSettingRow[]> {
  if (mockApiEnabled()) {
    return mockBackend.listSiteSettings(companyId, SITE_BUILDER_OWNER_OVERLAY_SETTING_KEY);
  }
  const headers: Record<string, string> = { Accept: 'application/json' };
  if (accessToken) headers.Authorization = `Bearer ${accessToken}`;
  if (companyId) headers['X-Company-Id'] = companyId;
  const url = `${API_BASE_URL}${BACKEND_NEWS_SITE_SETTINGS_PATH}?search=${encodeURIComponent(
    SITE_BUILDER_OWNER_OVERLAY_SETTING_KEY
  )}`;
  const res = await fetch(url, { method: 'GET', headers });
  if (!res.ok) {
    throw new Error(backendHttpErrorMessage(res.status, BACKEND_NEWS_SITE_SETTINGS_PATH));
  }
  const payload = (await res.json()) as PaginatedSiteSettings;
  return payload.results || [];
}

export async function loadOwnerOverlayFromBackend(
  companyId: string,
  accessToken?: string
): Promise<SiteConfigOwnerOverlay | null> {
  const rows = await listSiteSettingsRows(companyId, accessToken);
  const row = rows.find((r) => r.key === SITE_BUILDER_OWNER_OVERLAY_SETTING_KEY);
  if (!row?.value) return null;
  const json = parseJsonSettingValue(row.value);
  return parseSiteConfigOwnerOverlay(json);
}

export async function saveOwnerOverlayToBackend(params: {
  accessToken: string;
  companyId: string;
  overlay: SiteConfigOwnerOverlay;
}): Promise<{ version: number }> {
  const version = Date.now();
  const overlay: SiteConfigOwnerOverlay = { ...params.overlay, version };

  if (mockApiEnabled()) {
    mockBackend.upsertSiteSettingJson(params.companyId, SITE_BUILDER_OWNER_OVERLAY_SETTING_KEY, overlay);
    return { version };
  }

  const rows = await listSiteSettingsRows(params.companyId, params.accessToken);
  const existing = rows.find((r) => r.key === SITE_BUILDER_OWNER_OVERLAY_SETTING_KEY);
  const body = {
    key: SITE_BUILDER_OWNER_OVERLAY_SETTING_KEY,
    value: JSON.stringify(overlay),
    type: 'json',
    is_public: true,
    description: 'Site-builder owner runtime settings overlay',
  };

  const writePath = existing
    ? `${BACKEND_NEWS_SITE_SETTINGS_PATH}${existing.id}/`
  : BACKEND_NEWS_SITE_SETTINGS_PATH;
  const method = existing ? 'PATCH' : 'POST';

  const res = await backendAuthedFetch(writePath, params.accessToken, params.companyId, {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  if (!res.ok) {
    throw new Error(await readBackendErrorMessage(res, writePath));
  }
  return { version };
}

export function ownerOverlaySaveErrorMessage(err: unknown): string {
  if (err instanceof Error && err.message.startsWith('Backend returned ')) {
    return err.message.split(':')[0] || err.message;
  }
  if (err instanceof Error) return err.message;
  return 'Save failed';
}

export function ownerOverlayRouteError(err: unknown): { error: string; status: number } {
  if (err instanceof BackendApiError && err.upstream) {
    return {
      error: backendHttpErrorMessage(err.upstream.httpStatus, err.upstream.path),
      status:
        err.upstream.httpStatus >= 400 && err.upstream.httpStatus < 600
          ? err.upstream.httpStatus
          : 502,
    };
  }
  const error = ownerOverlaySaveErrorMessage(err);
  if (error.startsWith('Backend returned ')) {
    return { error, status: httpStatusFromBackendErrorMessage(error) };
  }
  return { error, status: 502 };
}

export { backendHttpErrorMessage };