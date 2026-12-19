/** Comma-separated allowlist; feature off when unset or empty. */
export function parseAdminEmails(raw: string | undefined): string[] {
  if (!raw?.trim()) return [];
  return raw
    .split(',')
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
}

export function adminEmailsConfigured(): string[] {
  return parseAdminEmails(process.env.ADMIN_EMAILS);
}

export function platformChangeRequestsFeatureEnabled(): boolean {
  return adminEmailsConfigured().length > 0;
}

export function emailAllowedForPlatformAdmin(email: string | undefined, allowlist?: string[]): boolean {
  const list = allowlist ?? adminEmailsConfigured();
  if (!list.length || !email?.trim()) return false;
  return list.includes(email.trim().toLowerCase());
}