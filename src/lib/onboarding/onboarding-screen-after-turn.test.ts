import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { resolveOnboardingScreenAfterTurn } from './onboarding-screen-after-turn';

describe('resolveOnboardingScreenAfterTurn', () => {
  it('stays on chat when review phase picks an extra (regression)', () => {
    const screen = resolveOnboardingScreenAfterTurn({
      currentScreen: 'chat',
      previousPhase: 'open_chat',
      nextPhase: 'review',
      userOutbound: 'Shop + contact page',
    });
    assert.equal(screen, 'chat');
  });

  it('opens review when explicitly going to review', () => {
    const screen = resolveOnboardingScreenAfterTurn({
      currentScreen: 'chat',
      previousPhase: 'open_chat',
      nextPhase: 'review',
      userOutbound: 'go to review',
      answerReviewCompleted: true,
    });
    assert.equal(screen, 'review');
  });

  it('opens review when first entering review phase from answer flow', () => {
    const screen = resolveOnboardingScreenAfterTurn({
      currentScreen: 'chat',
      previousPhase: 'answer_review',
      nextPhase: 'review',
      userOutbound: 'Continue to review',
    });
    assert.equal(screen, 'review');
  });
});

describe('resolveOnboardingScreenAfterTurn after saving optional extras', () => {
  for (const token of ['__extras_continue__', '__extras_skip__']) {
    it('from ' + token + ' stays in chat until answers are checked (no automatic AI call), then goes to review', () => {
      const base = {
        currentScreen: 'chat' as const,
        previousPhase: 'optional_extras' as const,
        nextPhase: 'open_chat' as const,
        userOutbound: token,
      };
      assert.equal(
        resolveOnboardingScreenAfterTurn({ ...base, answerReviewCompleted: false }),
        'chat'
      );
      assert.equal(
        resolveOnboardingScreenAfterTurn({ ...base, answerReviewCompleted: true }),
        'review'
      );
    });
  }
  it('stays in chat when the open_chat turn was not an extras save', () => {
    assert.equal(
      resolveOnboardingScreenAfterTurn({
        currentScreen: 'chat',
        previousPhase: 'payments_providers',
        nextPhase: 'open_chat',
        userOutbound: 'Yoco',
        answerReviewCompleted: false,
      }),
      'chat'
    );
  });
});

describe('resolveOnboardingScreenAfterTurn answer-review gate', () => {
  it('opens Check my answers instead of review when the answer review is not completed', () => {
    assert.equal(
      resolveOnboardingScreenAfterTurn({
        currentScreen: 'chat',
        previousPhase: 'open_chat',
        nextPhase: 'review',
        userOutbound: 'go to review',
        answerReviewCompleted: false,
      }),
      'answer_review'
    );
  });
  it('opens review once the answer review is completed', () => {
    assert.equal(
      resolveOnboardingScreenAfterTurn({
        currentScreen: 'chat',
        previousPhase: 'open_chat',
        nextPhase: 'review',
        userOutbound: 'go to review',
        answerReviewCompleted: true,
      }),
      'review'
    );
  });
});