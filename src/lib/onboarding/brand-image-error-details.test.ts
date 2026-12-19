import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { formatBrandImageErrorDetails, mapHttpStatusToImageErrorCode } from './brand-image-error-details';

describe('brand image error details', () => {
  it('formats HTTP status and public code', () => {
    const line = formatBrandImageErrorDetails({
      code: 'image_request_too_large',
      httpStatus: 413,
      apiError: 'payload too large',
    });
    assert.match(line, /HTTP 413/);
    assert.match(line, /request_too_large/);
    assert.match(line, /payload too large/);
  });

  it('maps 413 to request too large code', () => {
    assert.equal(mapHttpStatusToImageErrorCode(413), 'image_request_too_large');
    assert.equal(mapHttpStatusToImageErrorCode(403), 'image_api_key_missing');
  });
});