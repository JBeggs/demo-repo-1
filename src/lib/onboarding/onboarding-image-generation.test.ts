import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  shouldAddChatMessageAfterBrandImageApi,
  type GenerateImagesApiResponse,
} from './onboarding-image-generation';

describe('brand image API chat messages', () => {
  it('adds assistant message only on successful image generation', () => {
    const ok: GenerateImagesApiResponse = {
      ok: true,
      status: 'done',
      images: ['data:image/png;base64,abc'],
    };
    assert.ok(shouldAddChatMessageAfterBrandImageApi(ok));

    const failed: GenerateImagesApiResponse = {
      ok: false,
      status: 'failed',
      errorCode: 'image_run_failed',
    };
    assert.ok(!shouldAddChatMessageAfterBrandImageApi(failed));
  });
});