import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { bulkRowFromCsv } from './bulk-product-row';

describe('bulkRowFromCsv', () => {
  const categories = [
    { id: 'cat-1', slug: 'bread', name: 'Bread' },
    { id: 'cat-2', slug: 'cakes', name: 'Cakes' },
  ] as const;

  it('maps CSV category slug to category id', () => {
    const row = bulkRowFromCsv(
      {
        name: 'Loaf',
        price: '10',
        description: '',
        category_slug: 'bread',
        stock_quantity: '',
        sku: '',
        status: 'active',
      },
      [...categories]
    );
    assert.equal(row.categoryId, 'cat-1');
    assert.equal('category_slug' in row, false);
  });

  it('leaves categoryId empty when slug is unknown', () => {
    const row = bulkRowFromCsv(
      {
        name: 'X',
        price: '1',
        description: '',
        category_slug: 'typo-slug',
        stock_quantity: '',
        sku: '',
        status: 'active',
      },
      [...categories]
    );
    assert.equal(row.categoryId, '');
  });
});