import { mockApiEnabled } from './mock-backend';
import { aiUsageBackendEnabled } from './ai-usage-backend';
import { serverRunsOnVercel } from './server-writable-path';

/**
 * On Vercel, filesystem under /tmp is not durable across isolates — skip local draft files.
 * Browser localStorage + authenticated company PATCH are the durable paths.
 */
export function onboardingDraftDiskEnabled(): boolean {
  if (mockApiEnabled()) return true;
  return !serverRunsOnVercel();
}

/** Production Vercel must bill AI through 3pillars (docs/BACKEND_COMMERCE.md). Call from AI routes only. */
export function assertVercelAiUsageBackend(): void {
  if (mockApiEnabled()) return;
  if (serverRunsOnVercel() && !aiUsageBackendEnabled()) {
    throw new Error(
      'Missing environment variable AI_USAGE_BACKEND=true (required when VERCEL=1). Onboarding and owner AI allowances use 3pillars — local ai-usage.json is not durable on serverless.'
    );
  }
}