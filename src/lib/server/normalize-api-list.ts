/**
 * Normalize paginated or wrapped API payloads to a plain array.
 * Safe for build-time fetchers (sitemap, static generation).
 */
export function normalizeApiList<T>(input: unknown): T[] {
  if (Array.isArray(input)) return input as T[];
  if (input == null || typeof input !== 'object') return [];

  const o = input as Record<string, unknown>;

  if (Array.isArray(o.results)) return o.results as T[];
  if (Array.isArray(o.data)) return o.data as T[];

  const data = o.data;
  if (data && typeof data === 'object') {
    const inner = data as Record<string, unknown>;
    if (Array.isArray(inner.results)) return inner.results as T[];
    if (Array.isArray(inner.data)) return inner.data as T[];
  }

  return [];
}