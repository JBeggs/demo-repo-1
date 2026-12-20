/**
 * Registry of every server mutable-store root (used by Vercel writable-path tests).
 * Add new on-disk stores here when introduced.
 */
import { resolveBrandImageCandidatesRoot } from './brand-image-candidate-store';
import { brandImageJobCacheRoot } from './brand-image-job-result-store';
import { resolveAiUsageDataDir } from './ai-usage-local';
import { resolvePlatformChangeRequestDataDir } from './platform-change-request-store';
import { onboardingDraftStorageDir } from './onboarding-draft-path';

export function listServerMutableStoreRoots(): { name: string; path: string }[] {
  return [
    { name: 'ai-usage', path: resolveAiUsageDataDir() },
    { name: 'platform-change-requests', path: resolvePlatformChangeRequestDataDir() },
    { name: 'brand-image-candidates', path: resolveBrandImageCandidatesRoot() },
    { name: 'brand-image-job-cache', path: brandImageJobCacheRoot() },
    { name: 'onboarding-drafts', path: onboardingDraftStorageDir() },
  ];
}