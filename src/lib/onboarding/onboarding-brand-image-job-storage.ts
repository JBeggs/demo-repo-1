import type { OnboardingBrandImageCursorJob } from '@/lib/server/onboarding-brand-image-cursor';

const SESSION_KEY = 'sitebuilder_onboarding_brand_image_job_v1';

/** iOS 12–14: CustomEvent constructor can throw on some builds — use Event fallback. */
export function dispatchBrandImageJobEvent(): void {
  if (typeof window === 'undefined') return;
  try {
    if (typeof CustomEvent === 'function') {
      window.dispatchEvent(new CustomEvent('sitebuilder-brand-image-job'));
      return;
    }
  } catch {
    // fall through
  }
  try {
    const ev = document.createEvent('Event');
    ev.initEvent('sitebuilder-brand-image-job', true, true);
    window.dispatchEvent(ev);
  } catch {
    // ignore
  }
}

export function persistBrandImageCursorJob(
  job: OnboardingBrandImageCursorJob | undefined
): void {
  if (typeof sessionStorage === 'undefined') return;
  try {
    if (!job) {
      sessionStorage.removeItem(SESSION_KEY);
      return;
    }
    const raw = JSON.stringify(job);
    const prev = sessionStorage.getItem(SESSION_KEY);
    if (prev === raw) return;
    sessionStorage.setItem(SESSION_KEY, raw);
    dispatchBrandImageJobEvent();
  } catch {
    // private mode / quota
  }
}

export function readBrandImageCursorJob(): OnboardingBrandImageCursorJob | undefined {
  if (typeof sessionStorage === 'undefined') return undefined;
  try {
    const raw = sessionStorage.getItem(SESSION_KEY);
    if (!raw) return undefined;
    const parsed = JSON.parse(raw) as OnboardingBrandImageCursorJob;
    if (!parsed?.agentId || !parsed?.runId || !parsed?.kind) return undefined;
    return parsed;
  } catch {
    return undefined;
  }
}

export function clearBrandImageCursorJobStorage(): void {
  persistBrandImageCursorJob(undefined);
}