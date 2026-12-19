/** In-memory logo/banner previews (never localStorage — iOS Safari quota). */

const store = new Map<string, string>();

export const BRAND_PREVIEW_MEM_PREFIX = 'brand-preview-mem:';

export function isBrandPreviewMemoryUrl(url: string): boolean {
  return url.startsWith(BRAND_PREVIEW_MEM_PREFIX);
}

export function stashBrandPreviewMemoryKey(dataUrl: string): string {
  const key = `${BRAND_PREVIEW_MEM_PREFIX}${store.size}-${Date.now().toString(36)}`;
  store.set(key, dataUrl);
  return key;
}

export function stashBrandPreviewMemoryKeys(dataUrls: string[]): string[] {
  return dataUrls.map((url) =>
    url.startsWith('data:') ? stashBrandPreviewMemoryKey(url) : url
  );
}

export function resolveBrandPreviewMemoryUrl(url: string): string {
  if (!isBrandPreviewMemoryUrl(url)) return url;
  return store.get(url) || url;
}

export function clearBrandPreviewMemory(): void {
  store.clear();
}