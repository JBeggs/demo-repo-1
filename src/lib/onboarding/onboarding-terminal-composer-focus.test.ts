import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  shouldAutoFocusTerminalPassword,
  shouldAutoFocusTerminalTextarea,
  type TerminalComposerFocusContext,
} from './onboarding-terminal-composer-focus';

function ctx(
  overrides: Partial<TerminalComposerFocusContext> = {}
): TerminalComposerFocusContext {
  return {
    loading: false,
    launching: false,
    brandImageBusy: false,
    browsingHistory: false,
    terminalChatOpen: false,
    terminalPreviewOpen: false,
    answerReviewOpen: false,
    isVisualPrimaryStep: false,
    phase: 'company_name',
    ...overrides,
  };
}

describe('shouldAutoFocusTerminalTextarea', () => {
  it('focuses on a live text step when idle', () => {
    assert.equal(shouldAutoFocusTerminalTextarea(ctx()), true);
  });

  it('does not focus while loading', () => {
    assert.equal(shouldAutoFocusTerminalTextarea(ctx({ loading: true })), false);
  });

  it('does not focus while browsing history', () => {
    assert.equal(shouldAutoFocusTerminalTextarea(ctx({ browsingHistory: true })), false);
  });

  it('does not focus with chat or preview overlay open', () => {
    assert.equal(shouldAutoFocusTerminalTextarea(ctx({ terminalChatOpen: true })), false);
    assert.equal(shouldAutoFocusTerminalTextarea(ctx({ terminalPreviewOpen: true })), false);
  });

  it('does not focus on visual-primary or password steps', () => {
    assert.equal(
      shouldAutoFocusTerminalTextarea(ctx({ isVisualPrimaryStep: true, phase: 'layout' })),
      false
    );
    assert.equal(shouldAutoFocusTerminalTextarea(ctx({ phase: 'account_password' })), false);
  });

  it('focuses again after validation error when loading clears', () => {
    assert.equal(shouldAutoFocusTerminalTextarea(ctx({ loading: true })), false);
    assert.equal(shouldAutoFocusTerminalTextarea(ctx({ loading: false })), true);
  });
});

describe('shouldAutoFocusTerminalPassword', () => {
  it('focuses on password step when idle', () => {
    assert.equal(
      shouldAutoFocusTerminalPassword(ctx({ phase: 'account_password' })),
      true
    );
  });

  it('does not focus on other phases', () => {
    assert.equal(shouldAutoFocusTerminalPassword(ctx({ phase: 'company_name' })), false);
  });

  it('does not focus while loading or overlays are open', () => {
    assert.equal(
      shouldAutoFocusTerminalPassword(ctx({ phase: 'account_password', loading: true })),
      false
    );
    assert.equal(
      shouldAutoFocusTerminalPassword(
        ctx({ phase: 'account_password', answerReviewOpen: true })
      ),
      false
    );
  });
});