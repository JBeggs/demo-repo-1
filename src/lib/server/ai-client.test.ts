import assert from 'node:assert/strict';
import { afterEach, beforeEach, describe, it, mock } from 'node:test';
import {
  DEFAULT_AI_BASE_URL,
  AI_CHAT_COMPLETIONS_PATH,
  aiProviderHttpError,
  chatCompletion,
  isAiQuotaExceededResponse,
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

describe('isAiQuotaExceededResponse', () => {
  it('returns true for 429 regardless of body', () => {
    assert.equal(isAiQuotaExceededResponse(429, ''), true);
  });

  it('returns true for quota markers in body', () => {
    assert.equal(isAiQuotaExceededResponse(403, '{"error":"RESOURCE_EXHAUSTED"}'), true);
    assert.equal(isAiQuotaExceededResponse(400, 'insufficient_quota'), true);
    assert.equal(isAiQuotaExceededResponse(500, 'rate_limit_exceeded'), true);
    assert.equal(isAiQuotaExceededResponse(503, 'Quota Exceeded for project'), true);
  });

  it('returns false for unrelated errors', () => {
    assert.equal(isAiQuotaExceededResponse(400, 'invalid request'), false);
    assert.equal(isAiQuotaExceededResponse(401, 'unauthorized'), false);
    assert.equal(isAiQuotaExceededResponse(500, 'internal error'), false);
  });
});

const PRIMARY_BASE = 'https://primary.example/v1/';
const FALLBACK_BASE = 'https://fallback.example/v1/';

function okCompletion(content: string, toolCalls?: { name: string; arguments: string }[]) {
  const message: Record<string, unknown> = { content };
  if (toolCalls?.length) {
    message.tool_calls = toolCalls.map((t) => ({
      function: { name: t.name, arguments: t.arguments },
    }));
  }
  return {
    ok: true,
    status: 200,
    async text() {
      return '';
    },
    async json() {
      return { choices: [{ message }] };
    },
  };
}

function errorResponse(status: number, body: string) {
  return {
    ok: false,
    status,
    async text() {
      return body;
    },
    async json() {
      return {};
    },
  };
}

describe('chatCompletion failover', () => {
  const envKeys = [
    'AI_API_KEY',
    'AI_BASE_URL',
    'AI_MODEL',
    'AI_FALLBACK_API_KEY',
    'AI_FALLBACK_BASE_URL',
    'AI_FALLBACK_MODEL',
  ] as const;

  const saved: Partial<Record<(typeof envKeys)[number], string | undefined>> = {};
  let fetchMock: ReturnType<typeof mock.fn>;
  let warnSpy: ReturnType<typeof mock.method>;

  beforeEach(() => {
    for (const k of envKeys) {
      saved[k] = process.env[k];
    }
    process.env.AI_API_KEY = 'primary-key';
    process.env.AI_BASE_URL = PRIMARY_BASE;
    process.env.AI_MODEL = 'gemini-primary';
    delete process.env.AI_FALLBACK_API_KEY;
    delete process.env.AI_FALLBACK_BASE_URL;
    delete process.env.AI_FALLBACK_MODEL;
    fetchMock = mock.fn();
    globalThis.fetch = fetchMock as typeof fetch;
    warnSpy = mock.method(console, 'warn', () => {});
  });

  afterEach(() => {
    for (const k of envKeys) {
      if (saved[k] === undefined) delete process.env[k];
      else process.env[k] = saved[k];
    }
    mock.restoreAll();
  });

  it('primary 200 succeeds without calling fallback', async () => {
    fetchMock.mock.mockImplementation(async () => okCompletion('hello primary'));

    const result = await chatCompletion({
      system: 'sys',
      messages: [{ role: 'user', content: 'hi' }],
    });

    assert.equal(result.content, 'hello primary');
    assert.equal(fetchMock.mock.callCount(), 1);
    const [url, init] = fetchMock.mock.calls[0].arguments as [string, RequestInit];
    assert.equal(url, joinAiProviderUrl(PRIMARY_BASE, AI_CHAT_COMPLETIONS_PATH));
    assert.equal((init.headers as Record<string, string>).Authorization, 'Bearer primary-key');
    const body = JSON.parse(String(init.body)) as Record<string, unknown>;
    assert.equal(body.model, 'gemini-primary');
    assert.equal(warnSpy.mock.callCount(), 0);
  });

  it('primary 429 with fallback configured fails over to fallback URL/model/key', async () => {
    process.env.AI_FALLBACK_API_KEY = 'fallback-key';
    process.env.AI_FALLBACK_BASE_URL = FALLBACK_BASE;
    process.env.AI_FALLBACK_MODEL = 'groq-model';

    fetchMock.mock.mockImplementation(async (url: string, init?: RequestInit) => {
      const parsed = JSON.parse(String(init?.body)) as Record<string, unknown>;
      if (parsed.model === 'gemini-primary') {
        return errorResponse(429, 'rate_limit_exceeded');
      }
      assert.equal(parsed.model, 'groq-model');
      assert.equal(
        (init?.headers as Record<string, string>).Authorization,
        'Bearer fallback-key'
      );
      return okCompletion('fallback says hi', [
        { name: 'search', arguments: '{"q":"x"}' },
      ]);
    });

    const result = await chatCompletion({
      system: 'sys',
      messages: [{ role: 'user', content: 'hi' }],
      tools: [{ type: 'function', function: { name: 'search' } }],
      jsonMode: true,
    });

    assert.equal(result.content, 'fallback says hi');
    assert.deepEqual(result.toolCalls, [{ name: 'search', arguments: '{"q":"x"}' }]);
    assert.equal(fetchMock.mock.callCount(), 2);
    const fallbackCall = fetchMock.mock.calls[1].arguments as [string, RequestInit];
    assert.equal(fallbackCall[0], joinAiProviderUrl(FALLBACK_BASE, AI_CHAT_COMPLETIONS_PATH));
    const fallbackBody = JSON.parse(String(fallbackCall[1].body)) as Record<string, unknown>;
    assert.equal(fallbackBody.model, 'groq-model');
    assert.deepEqual(fallbackBody.response_format, { type: 'json_object' });
    assert.equal(warnSpy.mock.callCount(), 1);
  });

  it('primary 400 with fallback configured does not call fallback', async () => {
    process.env.AI_FALLBACK_API_KEY = 'fallback-key';
    process.env.AI_FALLBACK_BASE_URL = FALLBACK_BASE;
    process.env.AI_FALLBACK_MODEL = 'groq-model';

    fetchMock.mock.mockImplementation(async () => errorResponse(400, 'bad request'));

    await assert.rejects(
      () =>
        chatCompletion({
          system: 'sys',
          messages: [{ role: 'user', content: 'hi' }],
        }),
      /AI provider returned 400/
    );
    assert.equal(fetchMock.mock.callCount(), 1);
  });

  it('primary 500 with fallback configured does not call fallback', async () => {
    process.env.AI_FALLBACK_API_KEY = 'fallback-key';
    process.env.AI_FALLBACK_BASE_URL = FALLBACK_BASE;
    process.env.AI_FALLBACK_MODEL = 'groq-model';

    fetchMock.mock.mockImplementation(async () => errorResponse(500, 'server blew up'));

    await assert.rejects(
      () =>
        chatCompletion({
          system: 'sys',
          messages: [{ role: 'user', content: 'hi' }],
        }),
      /AI provider returned 500/
    );
    assert.equal(fetchMock.mock.callCount(), 1);
  });

  it('primary 429 without fallback configured throws primary 429 error', async () => {
    fetchMock.mock.mockImplementation(async () => errorResponse(429, 'too many requests'));

    await assert.rejects(
      () =>
        chatCompletion({
          system: 'sys',
          messages: [{ role: 'user', content: 'hi' }],
        }),
      /AI provider returned 429/
    );
    assert.equal(fetchMock.mock.callCount(), 1);
  });

  it('primary 429 where fallback also errors throws describing both', async () => {
    process.env.AI_FALLBACK_API_KEY = 'fallback-key';
    process.env.AI_FALLBACK_BASE_URL = FALLBACK_BASE;
    process.env.AI_FALLBACK_MODEL = 'groq-model';

    let call = 0;
    fetchMock.mock.mockImplementation(async () => {
      call += 1;
      if (call === 1) return errorResponse(429, 'quota exceeded');
      return errorResponse(503, 'fallback down');
    });

    await assert.rejects(
      () =>
        chatCompletion({
          system: 'sys',
          messages: [{ role: 'user', content: 'hi' }],
        }),
      /Primary AI provider quota exceeded \(429\)\. Fallback provider failed: AI provider returned 503/
    );
    assert.equal(fetchMock.mock.callCount(), 2);
  });
});