import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { normalizeApiList } from './server/normalize-api-list';

describe('public API product list parsing', () => {
  it('reads success wrapper data array from 3pillars public products', () => {
    const payload = {
      success: true,
      data: [{ id: '1', name: 'test', slug: 'test' }],
      pagination: { total: 1 },
    };
    const rows = normalizeApiList<typeof payload.data[0]>(payload);
    assert.equal(rows.length, 1);
    assert.equal(rows[0]?.name, 'test');
  });

  it('still supports results pagination shape', () => {
    const rows = normalizeApiList<{ id: string }>({ count: 1, results: [{ id: 'a' }] });
    assert.equal(rows[0]?.id, 'a');
  });
});