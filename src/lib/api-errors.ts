/**
 * Normalize Django/DRF validation errors from the 3pillars ecommerce API.
 */
export function parseApiFieldErrors(data: unknown): Record<string, string> {
  const out: Record<string, string> = {};
  if (!data || typeof data !== 'object') return out;

  const obj = data as Record<string, unknown>;
  const nested =
    obj.error && typeof obj.error === 'object'
      ? (obj.error as Record<string, unknown>).details
      : null;

  const source =
    nested && typeof nested === 'object'
      ? (nested as Record<string, unknown>)
      : obj;

  for (const [key, value] of Object.entries(source)) {
    if (key === 'error' || key === 'success' || key === 'detail') continue;
    if (Array.isArray(value) && value.length > 0 && typeof value[0] === 'string') {
      out[key] = value[0];
    } else if (typeof value === 'string') {
      out[key] = value;
    }
  }

  return out;
}