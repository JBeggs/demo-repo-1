import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { classifyImageProviderFailure } from './ai-image-errors';

describe('classifyImageProviderFailure', () => {
  it('maps missing key to image_api_key_missing', () => {
    const err = classifyImageProviderFailure(
      401,
      JSON.stringify({ error: { code: 'invalid_api_key', message: 'Incorrect API key' } })
    );
    assert.equal(err.code, 'image_api_key_missing');
    assert.equal(err.providerCode, 'invalid_api_key');
  });

  it('maps model not found to image_model_unavailable', () => {
    const err = classifyImageProviderFailure(
      404,
      JSON.stringify({ error: { code: 'model_not_found', message: 'The model does not exist' } })
    );
    assert.equal(err.code, 'image_model_unavailable');
  });

  it('maps safety to image_content_filtered', () => {
    const err = classifyImageProviderFailure(
      400,
      JSON.stringify({ error: { code: 'content_policy_violation', message: 'safety system' } })
    );
    assert.equal(err.code, 'image_content_filtered');
  });
});