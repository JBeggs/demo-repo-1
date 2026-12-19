import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { imageGenerationFailurePayload } from './onboarding-generate-images-shared';
import type { OnboardingState } from '@/lib/onboarding/types';

describe('imageGenerationFailurePayload', () => {
  it('includes publicErrorCode for logs and omits client debug by default', () => {
    const state = { phase: 'logo' } as OnboardingState;
    const payload = imageGenerationFailurePayload('logo', state, 'image_api_key_missing', {
      step: 'start',
    });
    assert.equal(payload.publicErrorCode, 'missing_config');
    assert.equal(payload.showDebugErrors, false);
    assert.equal(payload.state?.imageGenerationError?.debug, undefined);
    assert.equal(payload.state?.phase, 'logo');
    assert.equal(payload.debugError, undefined);
  });

  it('includes step in client debug when SHOW_DEBUG_ERRORS is enabled', () => {
    const prev = process.env.SHOW_DEBUG_ERRORS;
    process.env.SHOW_DEBUG_ERRORS = 'true';
    try {
      const state = { phase: 'logo' } as OnboardingState;
      const payload = imageGenerationFailurePayload('logo', state, 'image_run_failed', {
        step: 'cursor_artifact_list',
        debugMessage: 'no artifacts',
        httpStatus: 502,
      });
      assert.equal(payload.showDebugErrors, true);
      assert.equal(payload.state?.imageGenerationError?.debug?.step, 'cursor_artifact_list');
      assert.equal(payload.state?.imageGenerationError?.debug?.httpStatus, 502);
      assert.equal(payload.debugError?.step, 'cursor_artifact_list');
    } finally {
      if (prev === undefined) delete process.env.SHOW_DEBUG_ERRORS;
      else process.env.SHOW_DEBUG_ERRORS = prev;
    }
  });
});