import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { newsTenantHeaders } from './news-backend';

describe('newsTenantHeaders', () => {
  it('sends company id and slug for article reads', () => {
    assert.deepEqual(newsTenantHeaders('id-123', 'happy-chickens'), {
      'X-Company-Id': 'id-123',
      'X-Company-Slug': 'happy-chickens',
    });
  });
});
