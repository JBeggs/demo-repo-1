import { createHash } from 'crypto';
import path from 'path';
import { serverWritablePath, serverRunsOnVercel } from './server-writable-path';

export const ONBOARDING_DRAFT_FILE_LEGACY = 'onboarding-draft.json';

/** Directory for per-browser-session onboarding drafts (never one shared file). */
export function onboardingDraftStorageDir(): string {
  const overrideDir = process.env.ONBOARDING_DRAFT_DIR?.trim();
  if (overrideDir) return overrideDir;
  return serverWritablePath('.data', 'onboarding-drafts');
}

/** Stable filesystem name for an onboarding AI session token (cookie sb_ai_session_token). */
export function onboardingDraftFilenameForSession(sessionToken: string): string {
  const normalized = sessionToken.trim();
  if (!normalized) {
    throw new Error('onboarding_draft_session_required');
  }
  const hash = createHash('sha256').update(normalized).digest('hex').slice(0, 40);
  return `${hash}.json`;
}

export function resolveOnboardingDraftPath(sessionToken: string): string {
  return path.join(onboardingDraftStorageDir(), onboardingDraftFilenameForSession(sessionToken));
}

export function onboardingDraftOnServerless(): boolean {
  return serverRunsOnVercel();
}

/** @deprecated single-file path — used only to delete legacy shared drafts on Vercel. */
export function resolveLegacySharedOnboardingDraftPath(): string {
  const override = process.env.ONBOARDING_DRAFT_PATH?.trim();
  if (override) return override;
  if (serverRunsOnVercel()) {
    return serverWritablePath(ONBOARDING_DRAFT_FILE_LEGACY);
  }
  return path.join(process.cwd(), ONBOARDING_DRAFT_FILE_LEGACY);
}