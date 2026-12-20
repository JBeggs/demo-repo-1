import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { emptyOnboardingState } from './types';
import { invalidateCompletedAnswerReview } from './invalidate-answer-review';

describe('invalidateCompletedAnswerReview', () => {
  it('clears completed when the user edits after answer review', () => {
    const prev = {
      ...emptyOnboardingState(),
      answerReview: { proposals: [], decisions: {}, completed: true },
    };
    const next = invalidateCompletedAnswerReview(true, prev, {
      ...prev,
      companyName: 'Edited',
    });
    assert.equal(next.answerReview?.completed, false);
  });

  it('does not clear completed when only password changes', () => {
    const prev = {
      ...emptyOnboardingState(),
      password: 'old-pass-12345678',
      answerReview: { proposals: [], decisions: {}, completed: true },
    };
    const next = invalidateCompletedAnswerReview(true, prev, {
      ...prev,
      password: 'new-pass-12345678',
      accessToken: undefined,
    });
    assert.equal(next.answerReview?.completed, true);
  });

  it('does not change state when answer review was not completed', () => {
    const prev = emptyOnboardingState();
    const next = invalidateCompletedAnswerReview(false, prev, {
      ...prev,
      companyName: 'Edited',
    });
    assert.equal(next.answerReview?.completed, undefined);
  });
});