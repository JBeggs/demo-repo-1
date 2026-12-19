import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  isBrandPreviewMemoryUrl,
  resolveBrandPreviewMemoryUrl,
  stashBrandPreviewMemoryKeys,
} from './brand-image-preview-memory';

describe('brand image preview memory', () => {
  it('stores data URLs under short keys', () => {
    const keys = stashBrandPreviewMemoryKeys([
      'data:image/webp;base64,abc',
      '/api/onboarding/brand-image/candidate?set=x',
    ]);
    assert.match(keys[0], /^brand-preview-mem:/);
    assert.ok(isBrandPreviewMemoryUrl(keys[0]));
    assert.equal(keys[1], '/api/onboarding/brand-image/candidate?set=x');
    assert.equal(resolveBrandPreviewMemoryUrl(keys[0]), 'data:image/webp;base64,abc');
  });
});