import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { emptyOnboardingState } from './types';
import {
  sanitizeOnboardingMessagesForServer,
  sanitizeOnboardingState,
} from './sanitize-draft';

describe('sanitize onboarding draft for server sync', () => {
  it('strips base64 logo candidates from server payload', () => {
    const huge = `data:image/png;base64,${'A'.repeat(200_000)}`;
    const state = {
      ...emptyOnboardingState(),
      generatedLogoCandidates: [huge, huge, huge],
      logoDataUrl: huge,
      bannerDataUrl: huge,
    };
    const sanitized = sanitizeOnboardingState(state);
    assert.equal(sanitized.generatedLogoCandidates, undefined);
    assert.equal(sanitized.logoDataUrl, undefined);
    assert.equal(sanitized.generatedLogoCandidatesCount, 3);
    assert.equal(sanitized.generatedLogoCandidatesStoredLocally, true);
    const json = JSON.stringify(sanitized);
    assert.ok(json.length < 10_000);
  });

  it('redacts image data URLs in chat messages', () => {
    const out = sanitizeOnboardingMessagesForServer([
      { id: '1', role: 'user', content: 'data:image/png;base64,abc', createdAt: 1 },
      { id: '2', role: 'assistant', content: 'hello', createdAt: 2 },
    ]);
    assert.equal(out[0].content, '[stored-in-browser]');
    assert.equal(out[1].content, 'hello');
  });
});