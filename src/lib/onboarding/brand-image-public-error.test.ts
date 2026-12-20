import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { brandImagePublicErrorCode } from './brand-image-public-error';

describe('brandImagePublicErrorCode', () => {
  it('maps internal codes to stable public codes', () => {
    assert.equal(brandImagePublicErrorCode('image_api_key_missing'), 'missing_config');
    assert.equal(brandImagePublicErrorCode('image_timeout'), 'timeout');
    assert.equal(brandImagePublicErrorCode('image_provider_error'), 'provider_error');
    assert.equal(brandImagePublicErrorCode('image_run_failed'), 'run_failed');
  });
});