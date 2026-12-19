import assert from 'node:assert/strict';
import { afterEach, describe, it } from 'node:test';
import { attachOnboardingResponseMeta } from './onboarding-api-response';

describe('attachOnboardingResponseMeta', () => {
  afterEach(() => {
    delete process.env.SHOW_DEBUG_ERRORS;
  });

  it('omits debugError when SHOW_DEBUG_ERRORS is unset', () => {
    const body = attachOnboardingResponseMeta({ ok: false }, {
      httpStatus: 500,
      code: 'test',
      message: 'secret token=abc123',
    });
    assert.equal(body.showDebugErrors, false);
    assert.equal(body.debugError, undefined);
  });

  it('debugError.message reflects the thrown error when SHOW_DEBUG_ERRORS=true', () => {
    process.env.SHOW_DEBUG_ERRORS = 'true';
    const body = attachOnboardingResponseMeta(
      { ok: false, error: 'Could not clear onboarding draft.' },
      { httpStatus: 503, code: 'draft_clear_failed' },
      new Error('boom')
    );
    assert.equal(body.showDebugErrors, true);
    assert.match(body.debugError?.message ?? '', /boom/);
  });

  it('omits friendly debug message when no caught error is provided', () => {
    process.env.SHOW_DEBUG_ERRORS = 'true';
    const body = attachOnboardingResponseMeta(
      { ok: false, error: 'Could not clear onboarding draft.' },
      {
        httpStatus: 413,
        code: 'image_request_too_large',
        message: 'Bearer sk_test_abcdefghijklmnop',
      }
    );
    assert.equal(body.showDebugErrors, true);
    assert.equal(body.debugError?.code, 'image_request_too_large');
    assert.notEqual(body.debugError?.message, 'Could not clear onboarding draft.');
    assert.equal(body.debugError?.message ?? '', '');
  });

  it('debugError.message differs from generic user error for progress failure', () => {
    process.env.SHOW_DEBUG_ERRORS = 'true';
    const body = attachOnboardingResponseMeta(
      { ok: false, error: 'Could not clear onboarding draft.', code: 'draft_clear_failed' },
      { httpStatus: 503, code: 'draft_clear_failed' },
      new Error('Cookies can only be modified in a Route Handler')
    );
    assert.notEqual(body.debugError?.message, body.error);
    assert.match(body.debugError?.message ?? '', /Cookies can only be modified/);
  });
});