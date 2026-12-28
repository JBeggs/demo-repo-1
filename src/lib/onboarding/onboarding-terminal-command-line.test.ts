import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { showTerminalBlinkCursor } from './onboarding-terminal-command-line';

describe('showTerminalBlinkCursor', () => {
  it('shows when ready, empty, and not focused', () => {
    assert.equal(
      showTerminalBlinkCursor({ ready: true, empty: true, focused: false }),
      true
    );
  });

  it('hides when user has typed or field is focused', () => {
    assert.equal(
      showTerminalBlinkCursor({ ready: true, empty: false, focused: false }),
      false
    );
    assert.equal(
      showTerminalBlinkCursor({ ready: true, empty: true, focused: true }),
      false
    );
  });

  it('hides when disabled or not ready', () => {
    assert.equal(
      showTerminalBlinkCursor({ ready: false, empty: true, focused: false }),
      false
    );
    assert.equal(
      showTerminalBlinkCursor({ ready: true, empty: true, focused: false, disabled: true }),
      false
    );
  });
});