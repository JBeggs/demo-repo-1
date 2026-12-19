import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { clearOnboardingDraft } from './onboarding-draft-store';

describe('clearOnboardingDraft', () => {
  it('succeeds when no draft file exists', async () => {
    await assert.doesNotReject(async () => clearOnboardingDraft('nonexistent-session-token'));
    await assert.doesNotReject(async () => clearOnboardingDraft(''));
  });
});