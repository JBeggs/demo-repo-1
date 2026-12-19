import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { normalizeOwnerProductWrite } from './owner-product-write-payload';

describe('normalizeOwnerProductWrite', () => {
  it('persists ordered gallery with first as main image', () => {
    const urls = ['https://cdn/a.jpg', 'https://cdn/b.jpg', 'https://cdn/c.jpg'];
    const result = normalizeOwnerProductWrite({
      name: 'Sample',
      category: 'cat-1',
      image: 'https://cdn/old-main.jpg',
      images: urls,
    });
    assert.ok(!('error' in result));
    if ('error' in result) throw new Error(result.error);
    assert.equal(result.image, urls[0]);
    assert.deepEqual(result.images, urls);
  });

  it('falls back to single image field when images omitted', () => {
    const result = normalizeOwnerProductWrite({
      name: 'One',
      category: 'cat-1',
      image: 'https://cdn/only.jpg',
    });
    assert.ok(!('error' in result));
    if ('error' in result) throw new Error(result.error);
    assert.deepEqual(result.images, ['https://cdn/only.jpg']);
    assert.equal(result.image, 'https://cdn/only.jpg');
  });

  it('requires name and category', () => {
    const result = normalizeOwnerProductWrite({ name: 'X' });
    assert.equal('error' in result && result.error, 'Name and category are required');
  });
});