import type { ProductCsvRow } from '@/lib/products-csv';
import type { Category } from '@/lib/types';

/** Bulk-add UI row — category stored as backend category id, not free-text slug. */
export type BulkProductRow = Omit<ProductCsvRow, 'category_slug'> & {
  categoryId: string;
};

export function emptyBulkProductRow(): BulkProductRow {
  return {
    name: '',
    price: '',
    description: '',
    categoryId: '',
    stock_quantity: '',
    sku: '',
    status: 'active',
  };
}

export function bulkRowFromCsv(
  row: ProductCsvRow,
  categories: Category[]
): BulkProductRow {
  const slug = row.category_slug.trim();
  let categoryId = '';
  if (slug) {
    const bySlug = categories.find((c) => c.slug === slug);
    const byId = categories.find((c) => c.id === slug);
    categoryId = bySlug?.id ?? byId?.id ?? '';
  }
  const { category_slug: _drop, ...rest } = row;
  return { ...rest, categoryId };
}