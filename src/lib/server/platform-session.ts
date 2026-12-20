import { mockApiEnabled } from './mock-backend';
import { loadSiteConfigFromDisk } from './load-site-config';
import { fetchBackendCompanyCurrent } from './backend-tenant-profile';

export type PlatformSession = {
  email: string;
  profileRole: string | null;
  isStaff: boolean;
};

export function isPlatformStaffSession(session: PlatformSession): boolean {
  if (session.isStaff) return true;
  return session.profileRole === 'admin';
}

export function bearerTokenFromRequest(request: Request): string | null {
  const authorization = request.headers.get('authorization');
  if (!authorization?.startsWith('Bearer ')) return null;
  const token = authorization.slice('Bearer '.length).trim();
  return token || null;
}

export async function resolvePlatformSession(request: Request): Promise<PlatformSession | null> {
  const accessToken = bearerTokenFromRequest(request);
  if (!accessToken) return null;

  if (mockApiEnabled()) {
    const testEmail = request.headers.get('x-test-user-email') || undefined;
    if (accessToken === 'mock-platform-staff') {
      return {
        email: testEmail || 'jody@3pillars.co.za',
        profileRole: 'admin',
        isStaff: true,
      };
    }
    if (accessToken === 'mock-access') {
      return {
        email: testEmail || 'owner@example.com',
        profileRole: 'business_owner',
        isStaff: false,
      };
    }
    if (accessToken === 'mock-visitor') {
      return {
        email: testEmail || 'visitor@example.com',
        profileRole: 'user',
        isStaff: false,
      };
    }
    return null;
  }

  const config = await loadSiteConfigFromDisk();
  const body = await fetchBackendCompanyCurrent(accessToken, config?.companyId);
  if (!body) return null;

  const email = (body.user?.email || body.email || '').trim();
  if (!email) return null;
  return {
    email,
    profileRole: body.profile?.role ?? body.membership?.role ?? null,
    isStaff: Boolean(body.user?.is_staff),
  };
}