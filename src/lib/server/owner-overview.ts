import { mockApiEnabled, mockBackend } from './mock-backend';
import { normalizeApiList } from './normalize-api-list';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'https://3pillars.pythonanywhere.com/api';

export async function publicApiCountProducts(companySlug: string): Promise<number> {
  if (mockApiEnabled()) {
    const list = await mockBackend.publicProducts(companySlug);
    return list.length;
  }
  const res = await fetch(`${API_BASE_URL}/v1/public/${encodeURIComponent(companySlug)}/products/`, {
    cache: 'no-store',
  });
  if (!res.ok) return 0;
  const data: unknown = await res.json().catch(() => null);
  return normalizeApiList(data).length;
}