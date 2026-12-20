import assert from 'node:assert/strict';
import { describe, it, beforeEach, afterEach } from 'node:test';
import { planMonthlyLimit } from '@/config/ai-allowances';
import { localConsumeOneAiEdit } from './ai-usage-local';
import { reserveAiEdit } from './ai-usage-store';
import { AiAllowanceExceededError } from './ai-usage-types';

describe('onboarding brand image AI usage', () => {
  const prevBackend = process.env.AI_USAGE_BACKEND;
  const prevMock = process.env.NEXT_PUBLIC_MOCK_API;

  beforeEach(() => {
    delete process.env.AI_USAGE_BACKEND;
    delete process.env.NEXT_PUBLIC_MOCK_API;
  });

  afterEach(() => {
    if (prevBackend === undefined) delete process.env.AI_USAGE_BACKEND;
    else process.env.AI_USAGE_BACKEND = prevBackend;
    if (prevMock === undefined) delete process.env.NEXT_PUBLIC_MOCK_API;
    else process.env.NEXT_PUBLIC_MOCK_API = prevMock;
  });

  it('throws when local session edits are exhausted', async () => {
    const key = `session:test-exhausted-${Date.now()}`;
    const limit = planMonthlyLimit('free');
    for (let i = 0; i < limit; i += 1) {
      await localConsumeOneAiEdit(key);
    }

    await assert.rejects(
      () => reserveAiEdit(key, undefined, 'onboarding'),
      (err: unknown) => err instanceof AiAllowanceExceededError
    );
  });
});