import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  DEFAULT_AI_BASE_URL,
  AI_CHAT_COMPLETIONS_PATH,
  aiProviderHttpError,
  joinAiProviderUrl,
} from './ai-client';

describe('ai-client URL join', () => {
  it('avoids double slash when base URL has trailing slash', () => {
    const url = joinAiProviderUrl(
      'https://generativelanguage.googleapis.com/v1beta/openai/',
      AI_CHAT_COMPLETIONS_PATH
    );
    assert.equal(
      url,
      'https://generativelanguage.googleapis.com/v1beta/openai/chat/completions'
    );
  });

  it('joins env-style base without trailing slash', () => {
    const url = joinAiProviderUrl('https://api.example.com/v1', '/chat/completions');
    assert.equal(url, 'https://api.example.com/v1/chat/completions');
  });

  it('matches default constant', () => {
    const url = joinAiProviderUrl(DEFAULT_AI_BASE_URL, AI_CHAT_COMPLETIONS_PATH);
    assert.ok(!url.includes('openai//'));
  });
});

describe('aiProviderHttpError', () => {
  it('includes status when body is empty', () => {
    assert.equal(
      aiProviderHttpError(404, ''),
      'AI provider returned 404 for /chat/completions.'
    );
  });

  it('appends a truncated body snippet', () => {
    const msg = aiProviderHttpError(400, 'invalid model');
    assert.match(msg, /^AI provider returned 400 for \/chat\/completions\. invalid model$/);
  });
});