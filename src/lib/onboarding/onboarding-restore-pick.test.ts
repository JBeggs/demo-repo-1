import test from 'node:test';
import assert from 'node:assert/strict';
import { pickNewestOnboardingSnapshot } from './onboarding-restore';
import { emptyOnboardingState } from './types';

const snap = (phase: string, updatedAt: number, completed: boolean) =>
  ({
    state: {
      ...emptyOnboardingState(),
      phase,
      answerReview: { proposals: [], decisions: {}, completed },
    },
    messages: [],
    screen: 'review',
    updatedAt,
  }) as never;

test('newer review snapshot beats older open_chat draft', () => {
  const local = snap('review', 2000, true);
  const server = snap('open_chat', 1000, false);
  assert.equal(pickNewestOnboardingSnapshot(local, server), local);
});

test('newer open_chat still beats older review', () => {
  const local = snap('review', 1000, true);
  const server = snap('open_chat', 2000, false);
  assert.equal(pickNewestOnboardingSnapshot(local, server), server);
});

test('forward progress before setup still wins by phase', () => {
  const local = snap('company_name', 3000, false);
  const server = snap('products', 1000, false);
  assert.equal(pickNewestOnboardingSnapshot(local, server), server);
});