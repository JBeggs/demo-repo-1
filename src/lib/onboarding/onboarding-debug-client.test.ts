import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { formatOnboardingDebugErrorLine } from './onboarding-debug-client';

describe('formatOnboardingDebugErrorLine', () => {
  it('shows upstream call, status, and body instead of friendly copy', () => {
    const line = formatOnboardingDebugErrorLine({
      step: 'account_setup',
      httpStatus: 401,
      code: 'email_registered_wrong_password',
      upstreamMethod: 'POST',
      upstreamPath: '/auth/register/',
      upstreamHttpStatus: 400,
      upstreamBody: '{"error":{"email":["already registered"]}}',
    });
    assert.match(line, /step=account_setup/);
    assert.match(line, /upstream=POST \/auth\/register\//);
    assert.match(line, /upstream HTTP 400/);
    assert.match(line, /confirm HTTP 401/);
    assert.match(line, /body=\{/);
    assert.doesNotMatch(line, /already registered on 3Pillars/);
  });
});