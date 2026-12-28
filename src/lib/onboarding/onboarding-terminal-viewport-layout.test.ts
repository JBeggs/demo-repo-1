import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  isOnboardingTerminalCompactViewport,
  ONBOARDING_TERMINAL_COMPACT_MAX_HEIGHT_PX,
} from './onboarding-terminal-viewport-layout';

describe('isOnboardingTerminalCompactViewport', () => {
  it('uses the documented compact threshold', () => {
    assert.equal(ONBOARDING_TERMINAL_COMPACT_MAX_HEIGHT_PX, 520);
  });

  it('is compact at or below 520px', () => {
    assert.equal(isOnboardingTerminalCompactViewport(520), true);
    assert.equal(isOnboardingTerminalCompactViewport(400), true);
  });

  it('is not compact above 520px', () => {
    assert.equal(isOnboardingTerminalCompactViewport(521), false);
    assert.equal(isOnboardingTerminalCompactViewport(800), false);
  });

  it('rejects invalid heights', () => {
    assert.equal(isOnboardingTerminalCompactViewport(0), false);
    assert.equal(isOnboardingTerminalCompactViewport(-1), false);
    assert.equal(isOnboardingTerminalCompactViewport(Number.NaN), false);
  });
});