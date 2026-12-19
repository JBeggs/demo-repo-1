import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  onboardingProgressFailureMessage,
  onboardingProgressFailureStatus,
} from './onboarding-progress-route';
import { PublishAuthError } from './publish-auth';

describe('onboarding progress route errors', () => {
  it('surfaces backend error text and status', () => {
    const err = new Error('Backend returned 502 for /companies/current/.');
    assert.equal(
      onboardingProgressFailureMessage(err, 'Could not clear onboarding draft.'),
      'Backend returned 502 for /companies/current/.'
    );
    assert.equal(onboardingProgressFailureStatus(err, 503), 502);
  });

  it('never returns empty message', () => {
    assert.equal(
      onboardingProgressFailureMessage(new Error('   '), 'Could not clear onboarding draft.'),
      'Could not clear onboarding draft.'
    );
  });

  it('uses PublishAuthError status', () => {
    const err = new PublishAuthError('Session expired', 401);
    assert.equal(onboardingProgressFailureStatus(err, 503), 401);
  });
});