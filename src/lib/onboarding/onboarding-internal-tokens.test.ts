import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  INTERNAL_QUICK_REPLY_TOKENS,
  displayInternalQuickReplyToken,
  displayUserChatContent,
  isInternalQuickReplyToken,
  userMessageDisplayText,
} from './onboarding-user-message';
import { normalizeOnboardingMessages } from './onboarding-chat-sanitize';
import type { ChatMessage } from './types';

const LANGS = ['en', 'af', 'zu', 'xh'] as const;

describe('internal quick-reply token display', () => {
  it('detects __token__ shape', () => {
    assert.ok(isInternalQuickReplyToken('__gen_logo__'));
    assert.ok(!isInternalQuickReplyToken('Generate logo with AI'));
  });

  for (const lang of LANGS) {
    it(`never shows raw __gen_logo__ for ${lang}`, () => {
      const label = displayUserChatContent('__gen_logo__', lang, 'logo');
      assert.ok(!isInternalQuickReplyToken(label));
      assert.ok(!label.includes('__gen_logo__'));
      if (lang === 'af') assert.match(label, /logo/i);
    });
  }

  it('localizes Afrikaans chip label and internal token the same way', () => {
    const fromChip = userMessageDisplayText('Genereer logo met KI', 'logo', 'af');
    const fromToken = displayUserChatContent('__gen_logo__', 'af', 'logo');
    assert.equal(fromChip, fromToken);
    assert.ok(!fromToken.includes('__'));
  });

  it('covers every registered internal token in all scripted languages', () => {
    for (const token of INTERNAL_QUICK_REPLY_TOKENS) {
      for (const lang of LANGS) {
        const label = displayInternalQuickReplyToken(token, lang);
        assert.ok(label.trim(), `${token} empty for ${lang}`);
        assert.ok(!isInternalQuickReplyToken(label), `${token} still raw for ${lang}`);
      }
    }
  });

  it('normalizeOnboardingMessages scrubs tokens restored from localStorage', () => {
    const stored: ChatMessage[] = [
      {
        id: '1',
        role: 'user',
        content: '__gen_banner__',
        createdAt: 1,
      },
      {
        id: '2',
        role: 'assistant',
        content: 'Hello',
        createdAt: 2,
      },
    ];
    const out = normalizeOnboardingMessages(stored, {
      chatLanguage: 'xh',
      phase: 'logo',
    });
    assert.equal(out[0]?.role, 'user');
    assert.ok(out[0]?.content);
    assert.ok(!isInternalQuickReplyToken(out[0]!.content));
    assert.ok(!out[0]!.content.includes('__gen_banner__'));
  });
});