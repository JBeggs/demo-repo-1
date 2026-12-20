import type { Category, Product } from '@/lib/types';
import {
  builtinStorefrontDemoProducts,
  builtinStorefrontDemoProductsNoImages,
} from '@/lib/storefront/builtin-storefront-products';
import { loadSiteConfigFromDisk } from './load-site-config';
import { mockApiEnabled, mockBackend } from './mock-backend';
import { normalizeApiList } from './normalize-api-list';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'https://3pillars.pythonanywhere.com/api';

async function fetchJsonList<T>(path: string): Promise<T[]> {
  try {
    const res = await fetch(`${API_BASE_URL}${path}`, {
      cache: 'no-store',
    });
    if (!res.ok) return [];
    const data: unknown = await res.json().catch(() => null);
    return normalizeApiList<T>(data);
  } catch {
    return [];
  }
}

async function demoProductsFallback(): Promise<Product[]> {
  if (mockApiEnabled() || process.env.NODE_ENV === 'development') {
    const cfg = await loadSiteConfigFromDisk();
    if (cfg?.demoStorefrontNoImages) return builtinStorefrontDemoProductsNoImages();
    return builtinStorefrontDemoProducts();
  }
  return [];
}

let e2eSitemapProductsThrowMessage: string | null = null;

/** E2E only (mock + E2E_TEST_HELPERS): force product catalog fetch to fail for sitemap tests. */
export function setE2eSitemapProductsThrowMessage(message: string | null): void {
  e2eSitemapProductsThrowMessage = message;
}

export async function fetchPublicProducts(slug: string): Promise<Product[]> {
  if (
    e2eSitemapProductsThrowMessage &&
    mockApiEnabled() &&
    process.env.E2E_TEST_HELPERS === 'true'
  ) {
    throw new Error(e2eSitemapProductsThrowMessage);
  }
  if (mockApiEnabled()) {
    if (process.env.E2E_PLACEHOLDER_SITE === '1') {
      return builtinStorefrontDemoProductsNoImages();
    }
    const cfg = await loadSiteConfigFromDisk();
    if (cfg?.demoStorefrontNoImages) {
      return builtinStorefrontDemoProductsNoImages();
    }
    const rows = await mockBackend.publicProducts(slug);
    const normalized = normalizeApiList<Product>(rows);
    if (normalized.length > 0) return normalized;
    return demoProductsFallback();
  }
  const remote = await fetchJsonList<Product>(`/v1/public/${slug}/products/`);
  if (remote.length > 0) return remote;
  return demoProductsFallback();
}

export async function fetchPublicCategories(slug: string): Promise<Category[]> {
  if (mockApiEnabled()) {
    const rows = await mockBackend.publicCategories(slug);
    return normalizeApiList<Category>(rows);
  }
  return fetchJsonList<Category>(`/v1/public/${slug}/categories/`);
}