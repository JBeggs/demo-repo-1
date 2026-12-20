import {
  companyMeMatchesRequest,
  patchProbeIndicatesManagePermission,
  unwrapApiData,
} from './publish-auth-logic';
import { mockApiEnabled } from './mock-backend';
import { loadSiteConfigFromDisk, readRawSiteConfigJson } from './load-site-config';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'https://3pillars.pythonanywhere.com/api';

export class PublishAuthError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

export type PublishCompany = {
  id: string;
  slug: string;
  name: string;
  email: string;
  phone?: string;
  description?: string;
  brand_color?: string;
  logo_url?: string;
  address_street?: string;
  address_city?: string;
  address_country?: string;
};

async function backendFetch(
  accessToken: string,
  companyId: string,
  path: string,
  init?: RequestInit
): Promise<Response> {
  return fetch(`${API_BASE_URL}${path}`, {
    ...init,
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'X-Company-Id': companyId,
      'Content-Type': 'application/json',
      ...(init?.headers as Record<string, string>),
    },
  });
}

export async function tryMockOwnerContext(request: Request): Promise<{
  companyId: string;
  accessToken: string;
} | null> {
  if (!mockApiEnabled()) return null;
  const authorization = request.headers.get('authorization');
  const companyId = request.headers.get('x-company-id');
  if (!authorization?.startsWith('Bearer ') || !companyId) return null;
  const accessToken = authorization.slice('Bearer '.length);
  if (accessToken !== 'mock-access' && accessToken !== 'mock-superuser') return null;
  const config = await loadSiteConfigFromDisk();
  const raw = config ? null : await readRawSiteConfigJson();
  const tenantId =
    config?.companyId ??
    (typeof raw?.companyId === 'string' ? raw.companyId : undefined);
  if (tenantId && tenantId === companyId) {
    return { companyId, accessToken };
  }
  return null;
}

export async function assertCanPublish(request: Request): Promise<{
  companyId: string;
  accessToken: string;
  company: PublishCompany;
}> {
  const authorization = request.headers.get('authorization');
  const companyId = request.headers.get('x-company-id');
  if (!authorization?.startsWith('Bearer ') || !companyId) {
    throw new PublishAuthError('Authentication required', 401);
  }
  const accessToken = authorization.slice('Bearer '.length);

  if (
    mockApiEnabled() &&
    (accessToken === 'mock-access' || accessToken === 'mock-superuser')
  ) {
    const config = await loadSiteConfigFromDisk();
    const raw = config ? null : await readRawSiteConfigJson();
    const tenantId =
      config?.companyId ??
      (typeof raw?.companyId === 'string' ? raw.companyId : undefined);
    if (tenantId && tenantId === companyId) {
      const name =
        config?.name ??
        (typeof raw?.name === 'string' ? raw.name : 'My business');
      const slug =
        config?.companySlug ??
        (typeof raw?.companySlug === 'string' ? raw.companySlug : 'site');
      const email =
        config?.contact?.email ??
        (typeof raw?.contact === 'object' &&
        raw?.contact &&
        typeof (raw.contact as { email?: string }).email === 'string'
          ? (raw.contact as { email: string }).email
          : 'owner@example.com');
      return {
        companyId,
        accessToken,
        company: {
          id: tenantId,
          slug,
          name,
          email,
          description: config?.description ?? (raw?.description as string | undefined),
          brand_color:
            config?.brandColor ??
            (typeof raw?.brandColor === 'string' ? raw.brandColor : undefined),
        },
      };
    }
  }

  const meRes = await backendFetch(accessToken, companyId, '/v1/companies/me/');
  if (meRes.status === 401) {
    throw new PublishAuthError('Session expired', 401);
  }
  if (!meRes.ok) {
    throw new PublishAuthError('Could not verify company access', 403);
  }

  const company = unwrapApiData<PublishCompany>(await meRes.json());
  if (!company?.id || !companyMeMatchesRequest(company.id, companyId)) {
    throw new PublishAuthError(
      'Requested company does not match your authenticated company context',
      403
    );
  }

  const probeRes = await backendFetch(accessToken, companyId, `/v1/companies/${companyId}/`, {
    method: 'PATCH',
    body: JSON.stringify({}),
  });
  if (probeRes.status === 401) {
    throw new PublishAuthError('Session expired', 401);
  }
  if (!patchProbeIndicatesManagePermission(probeRes.status)) {
    throw new PublishAuthError(
      'Only business owners, company admins, and platform staff can publish',
      403
    );
  }

  return { companyId, accessToken, company };
}

/**
 * Verifies Bearer + X-Company-Id for first-time (unconfigured) site flows.
 * Uses GET /v1/companies/me/ only — no baked site-config owner binding.
 */
export async function assertVerifiedOwnerBearer(request: Request): Promise<{
  companyId: string;
  accessToken: string;
  company: PublishCompany;
}> {
  const authorization = request.headers.get('authorization');
  const companyId = request.headers.get('x-company-id')?.trim();
  if (!authorization?.startsWith('Bearer ') || !companyId) {
    throw new PublishAuthError('Owner authentication required', 401);
  }
  const accessToken = authorization.slice('Bearer '.length).trim();
  if (!accessToken) {
    throw new PublishAuthError('Owner authentication required', 401);
  }

  if (
    mockApiEnabled() &&
    (accessToken === 'mock-access' || accessToken === 'mock-superuser')
  ) {
    const { serverGetCompany } = await import('./backend-server');
    const company = await serverGetCompany(accessToken, companyId);
    if (!company?.id || !companyMeMatchesRequest(company.id, companyId)) {
      throw new PublishAuthError(
        'Requested company does not match your authenticated company context',
        403
      );
    }
    return { companyId, accessToken, company };
  }

  const meRes = await backendFetch(accessToken, companyId, '/v1/companies/me/');
  if (meRes.status === 401) {
    throw new PublishAuthError('Session expired', 401);
  }
  if (!meRes.ok) {
    throw new PublishAuthError('Could not verify company access', 403);
  }

  const company = unwrapApiData<PublishCompany>(await meRes.json());
  if (!company?.id || !companyMeMatchesRequest(company.id, companyId)) {
    throw new PublishAuthError(
      'Requested company does not match your authenticated company context',
      403
    );
  }

  return { companyId, accessToken, company };
}

export async function patchCompanyWebsite(
  accessToken: string,
  companyId: string,
  website: string
): Promise<void> {
  const res = await backendFetch(accessToken, companyId, `/v1/companies/${companyId}/`, {
    method: 'PATCH',
    body: JSON.stringify({ website }),
  });
  if (!res.ok) {
    console.warn('Failed to PATCH company.website', await res.text());
  }
}