import {
  adminEmailsConfigured,
  emailAllowedForPlatformAdmin,
  platformChangeRequestsFeatureEnabled,
} from './platform-admin-emails';
import { isPlatformStaffSession, resolvePlatformSession, type PlatformSession } from './platform-session';

export class PlatformRouteNotFound extends Error {
  status = 404;
}

export function cursorApiConfigured(): boolean {
  return Boolean(process.env.CURSOR_API_KEY?.trim());
}

/** @deprecated Secret-only gate removed; kept for UI copy migration. */
export function platformAdminConfigured(): boolean {
  return platformChangeRequestsFeatureEnabled();
}

export type PlatformAccessDecision =
  | { allowed: true; session: PlatformSession }
  | { allowed: false; reason: 'disabled' | 'unauthenticated' | 'forbidden' };

export function evaluatePlatformChangeRequestAccess(input: {
  featureEnabled: boolean;
  session: PlatformSession | null;
  adminEmails: string[];
}): PlatformAccessDecision {
  if (!input.featureEnabled || input.adminEmails.length === 0) {
    return { allowed: false, reason: 'disabled' };
  }
  if (!input.session) {
    return { allowed: false, reason: 'unauthenticated' };
  }
  if (
    !isPlatformStaffSession(input.session) ||
    !emailAllowedForPlatformAdmin(input.session.email, input.adminEmails)
  ) {
    return { allowed: false, reason: 'forbidden' };
  }
  return { allowed: true, session: input.session };
}

export async function assertPlatformChangeRequestAccess(request: Request): Promise<PlatformSession> {
  const decision = evaluatePlatformChangeRequestAccess({
    featureEnabled: platformChangeRequestsFeatureEnabled(),
    adminEmails: adminEmailsConfigured(),
    session: await resolvePlatformSession(request),
  });
  if (!decision.allowed) {
    throw new PlatformRouteNotFound();
  }
  return decision.session;
}