import assert from 'node:assert/strict';
import { afterEach, describe, it } from 'node:test';
import {
  ONBOARDING_CHAT_GENERIC_ERROR,
  onboardingChatApiErrorMessage,
} from './onboarding-chat-error-response';
import { OnboardingGenerationError } from './onboarding-generation-error';

describe('onboardingChatApiErrorMessage', () => {
  afterEach(() => {
    delete process.env.SHOW_DEBUG_ERRORS;
  });

  it('returns generic copy when SHOW_DEBUG_ERRORS is off', () => {
    const err = new OnboardingGenerationError(
      'ai_not_configured',
      'AI_API_KEY is not configured',
      'chat_llm'
    );
    assert.equal(onboardingChatApiErrorMessage(err), ONBOARDING_CHAT_GENERIC_ERROR);
  });

  it('names AI_API_KEY when debug is on and code is ai_not_configured', () => {
    process.env.SHOW_DEBUG_ERRORS = 'true';
    const err = new OnboardingGenerationError(
      'ai_not_configured',
      'legacy internal message',
      'chat_llm'
    );
    assert.equal(onboardingChatApiErrorMessage(err), 'AI_API_KEY is not configured');
  });

  it('returns classified message when SHOW_DEBUG_ERRORS is 1', () => {
    process.env.SHOW_DEBUG_ERRORS = '1';
    const err = new OnboardingGenerationError('chat_empty_response', 'Chat AI returned an empty reply', 'chat_llm');
    assert.equal(onboardingChatApiErrorMessage(err), 'Chat AI returned an empty reply');
  });
});