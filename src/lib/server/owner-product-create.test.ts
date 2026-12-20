import assert from 'node:assert/strict';
import { beforeEach, describe, it } from 'node:test';
import { normalizeOwnerProductWrite } from '@/lib/products/owner-product-write-payload';
import { mockBackend } from './mock-backend';
import { serverCreateProduct } from './backend-server';

describe('owner product create gallery', () => {
  beforeEach(() => {
    process.env.NEXT_PUBLIC_MOCK_API = 'true';
    mockBackend.clearAllProducts();
  });

  it('serverCreateProduct stores full image gallery in mock backend', async () => {
    const urls = [
      'https://cdn/1.jpg',
      'https://cdn/2.jpg',
      'https://cdn/3.jpg',
      'https://cdn/4.jpg',
      'https://cdn/5.jpg',
    ];
    const payload = normalizeOwnerProductWrite({
      name: 'Gallery product',
      category: 'cat-1',
      image: urls[0],
      images: urls,
    });
    assert.ok(payload && !('error' in payload));

    const created = await serverCreateProduct('tok', 'company', payload);
    const row = await mockBackend.patchProduct(created.id, {});
    assert.equal(row.image, urls[0]);
    assert.deepEqual(row.images, urls);
  });
});