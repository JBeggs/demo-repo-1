import type { OnboardingState } from './types';
import { resolveBrandPreviewMemoryUrl } from './brand-image-preview-memory';

const previewToFull = new Map<string, string>();
const previewToFullSize = new Map<string, { width: number; height: number }>();

export function isBrandImageCandidatePreviewUrl(url: string): boolean {
  return url.startsWith('/api/onboarding/brand-image/candidate');
}

export function rememberBrandImageCandidateUrlPairs(
  previewUrls: string[] | undefined,
  fullUrls: string[] | undefined
): void {
  if (!previewUrls?.length || !fullUrls?.length) return;
  previewUrls.forEach((preview, i) => {
    const full = fullUrls[i];
    if (full) previewToFull.set(preview, full);
  });
}

/** Pixel size of the full image behind a preview, as measured by the server. */
export function rememberBrandImageCandidateSizes(
  previewUrls: string[] | undefined,
  sizes: { width: number; height: number }[] | undefined
): void {
  if (!previewUrls?.length || !sizes?.length) return;
  previewUrls.forEach((preview, i) => {
    const size = sizes[i];
    if (size) previewToFullSize.set(preview, size);
  });
}

export function brandImageCandidateFullSize(
  previewUrl: string
): { width: number; height: number } | undefined {
  return previewToFullSize.get(previewUrl);
}

export function brandImageCandidateFullUrl(previewUrl: string): string {
  return previewToFull.get(previewUrl) || previewUrl;
}

/**
 * The full-resolution image behind a picked candidate. `previewUrl` is the candidate key from the
 * picker (a memory key or a signed candidate URL). The preview thumbnail is never returned here.
 */
export async function fetchBrandImageCandidateDataUrl(previewUrl: string): Promise<string> {
  const fullUrl = brandImageCandidateFullUrl(previewUrl);
  const mem = resolveBrandPreviewMemoryUrl(fullUrl);
  if (mem.startsWith('data:')) return mem;
  if (!isBrandImageCandidatePreviewUrl(fullUrl)) {
    return fullUrl;
  }
  const res = await fetch(fullUrl, { credentials: 'include' });
  if (!res.ok) {
    console.error('[brand-image] candidate_fetch_failed', {
      httpStatus: res.status,
      url: fullUrl.split('?')[0],
    });
    throw new Error(`brand_image_candidate_fetch_failed:${res.status}`);
  }
  const blob = await res.blob();
  const buf = new Uint8Array(await blob.arrayBuffer());
  let binary = '';
  const chunk = 0x8000;
  for (let i = 0; i < buf.length; i += chunk) {
    binary += String.fromCharCode(...buf.subarray(i, i + chunk));
  }
  const b64 = btoa(binary);
  const mime = blob.type || 'image/png';
  return `data:${mime};base64,${b64}`;
}

/** Never persist multi-MB candidate blobs in localStorage — keep only set id + counts. */
export function stripBrandCandidatesForLocalStorage(state: OnboardingState): OnboardingState {
  const {
    generatedLogoCandidates,
    generatedBannerCandidates,
    ...rest
  } = state;
  void generatedLogoCandidates;
  void generatedBannerCandidates;
  const next: OnboardingState = { ...rest };
  if (state.generatedLogoCandidates?.length) {
    next.generatedLogoCandidatesCount = state.generatedLogoCandidates.length;
    next.generatedLogoCandidatesStoredLocally = undefined;
  }
  if (state.generatedBannerCandidates?.length) {
    next.generatedBannerCandidatesCount = state.generatedBannerCandidates.length;
    next.generatedBannerCandidatesStoredLocally = undefined;
  }
  return next;
}

export function localStoragePayloadByteLength(key: string): number {
  if (typeof window === 'undefined') return 0;
  const raw = localStorage.getItem(key);
  return raw ? new TextEncoder().encode(raw).length : 0;
}