export type ProductsPageTabId = 'quick' | 'list' | 'bulk';

const VALID: ProductsPageTabId[] = ['quick', 'list', 'bulk'];

export function parseProductsPageTab(value: string | undefined): ProductsPageTabId {
  if (value === 'quick-add') return 'quick';
  if (value && (VALID as string[]).includes(value)) {
    return value as ProductsPageTabId;
  }
  return 'list';
}

export const PRODUCTS_QUICK_ADD_HREF = '/products?tab=quick';