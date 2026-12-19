import assert from 'node:assert/strict';
import { afterEach, describe, it } from 'node:test';
import { BackendApiError, backendApiErrorToOnboardingDebug } from './backend-api-error';

describe('backendApiErrorToOnboardingDebug', () => {
  afterEach(() => {
    delete process.env.SHOW_DEBUG_ERRORS;
  });

  it('maps upstream metadata without friendly userMessage', () => {
    const err = new BackendApiError({
      status: 401,
      code: 'email_registered_wrong_password',
      userMessage: 'The email x@y.com is already registered on 3Pillars.',
      upstream: {
        method: 'POST',
        path: '/auth/login/',
        httpStatus: 401,
        responseBody: { error: 'Invalid username or password' },
      },
      launchStep: 'account_setup',
    });
    const debug = backendApiErrorToOnboardingDebug(err);
    assert.equal(debug.upstreamMethod, 'POST');
    assert.equal(debug.upstreamPath, '/auth/login/');
    assert.equal(debug.upstreamHttpStatus, 401);
    assert.match(debug.upstreamBody ?? '', /Invalid username/);
    assert.notEqual(debug.message, err.userMessage);
  });
});