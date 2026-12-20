import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  countAssistantOpenings,
  messageAsksForPassword,
  normalizeOnboardingMessages,
  sanitizeAssistantReply,
  scrubPasswordFromUserText,
} from './onboarding-chat-sanitize';
import { seedOpeningMessages } from './opening-turn';
import { runScriptedOnboardingTurn } from '@/lib/server/onboarding-script';
import { emptyOnboardingState, type ChatMessage } from './types';

const LEGACY =
  "Hi! I'm your site setup assistant. First, what's your email and a password on one line like: you@company.com / MySecurePass1";

describe('onboarding greeting & password scrub', () => {
  it('seed has exactly one assistant opening', () => {
    const seed = seedOpeningMessages();
    assert.equal(seed.length, 1);
    assert.equal(seed[0].role, 'assistant');
    assert.ok(seed[0].content.includes('Which language'));
  });

  it('dedupes legacy password intro + language opening', () => {
    const noisy: ChatMessage[] = [
      ...seedOpeningMessages(),
      { id: '2', role: 'assistant', content: LEGACY, createdAt: 2 },
      { id: '3', role: 'user', content: 'Hello', createdAt: 3 },
    ];
    const normalized = normalizeOnboardingMessages(noisy);
    assert.equal(countAssistantOpenings(normalized), 1);
    assert.ok(!normalized.some((m) => messageAsksForPassword(m.content)));
  });

  it('detects and replaces password prompts in assistant text', () => {
    assert.ok(messageAsksForPassword(LEGACY));
    const fixed = sanitizeAssistantReply(LEGACY, {
      ...emptyOnboardingState(),
      chatLanguage: 'en',
      phase: 'account_email',
    });
    assert.ok(!messageAsksForPassword(fixed));
    assert.ok(fixed.toLowerCase().includes('email'));
  });

  it('strips password from user one-line email/password', () => {
    assert.equal(
      scrubPasswordFromUserText('you@shop.co.za / Secret123!'),
      'you@shop.co.za'
    );
  });

  it('free-text hello before language does not yield password prompt', () => {
    const messages: ChatMessage[] = [
      ...seedOpeningMessages(),
      {
        id: 'u1',
        role: 'user',
        content: 'Hello, I want to build my company website.',
        createdAt: Date.now(),
      },
    ];
    const result = runScriptedOnboardingTurn(messages, emptyOnboardingState());
    assert.ok(!messageAsksForPassword(result.assistantMessage));
    assert.equal(result.state.chatLanguage, undefined);
    assert.equal(result.state.phase, 'language');
  });
});