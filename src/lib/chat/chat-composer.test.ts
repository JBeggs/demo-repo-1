import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  CHAT_COMPOSER_MAX_ROWS,
  messageForSend,
  shouldSubmitChatOnEnter,
} from './chat-composer';

describe('builder chat composer', () => {
  it('rejects empty sends but keeps internal newlines', () => {
    assert.equal(messageForSend(''), null);
    assert.equal(messageForSend('   \n  '), null);
    assert.equal(messageForSend('Hello\nWorld'), 'Hello\nWorld');
    assert.equal(messageForSend('  line one\nline two  '), 'line one\nline two');
  });

  it('Enter sends; Shift+Enter and IME composition do not', () => {
    assert.equal(shouldSubmitChatOnEnter('Enter', false, false), true);
    assert.equal(shouldSubmitChatOnEnter('Enter', true, false), false);
    assert.equal(shouldSubmitChatOnEnter('Enter', false, true), false);
    assert.equal(shouldSubmitChatOnEnter('a', false, false), false);
  });

  it('autogrow cap is six rows', () => {
    assert.equal(CHAT_COMPOSER_MAX_ROWS, 6);
  });
});