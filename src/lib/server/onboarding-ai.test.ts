import assert from 'node:assert/strict';
import { afterEach, beforeEach, describe, it, mock } from 'node:test';
import { emptyOnboardingState } from '@/lib/onboarding/types';
import { OnboardingGenerationError } from './onboarding-generation-error';
import { onboardingPlanToken } from '@/lib/onboarding/onboarding-plan-selection';
import { runOnboardingAiTurn } from './onboarding-ai';

function llmCompanyNameState() {
  return {
    ...emptyOnboardingState(),
    chatLanguage: 'fr',
    billingPlanId: 'free' as const,
    email: 'owner@example.com',
    firstName: 'Jean',
    lastName: 'Dupont',
    password: 'stored-password',
    phase: 'company_name' as const,
  };
}

function toolOnlyCompletion(companyName: string) {
  return {
    ok: true,
    status: 200,
    async text() {
      return '';
    },
    async json() {
      return {
        choices: [
          {
            message: {
              content: null,
              tool_calls: [
                {
                  function: {
                    name: 'update_onboarding_state',
                    arguments: JSON.stringify({ companyName }),
                  },
                },
              ],
            },
          },
        ],
      };
    },
  };
}

function textCompletion(content: string) {
  return {
    ok: true,
    status: 200,
    async text() {
      return '';
    },
    async json() {
      return {
        choices: [{ message: { content } }],
      };
    },
  };
}

describe('runOnboardingAiTurn tool-call-only LLM replies', () => {
  const envKeys = ['AI_API_KEY', 'AI_MODEL', 'AI_BASE_URL'] as const;
  const saved: Partial<Record<(typeof envKeys)[number], string | undefined>> = {};
  let fetchMock: ReturnType<typeof mock.fn>;

  beforeEach(() => {
    for (const k of envKeys) {
      saved[k] = process.env[k];
    }
    process.env.AI_API_KEY = 'test-key';
    process.env.AI_MODEL = 'test-model';
    process.env.AI_BASE_URL = 'https://ai.example/v1/';
    fetchMock = mock.fn();
    globalThis.fetch = fetchMock as typeof fetch;
  });

  afterEach(() => {
    for (const k of envKeys) {
      if (saved[k] === undefined) delete process.env[k];
      else process.env[k] = saved[k];
    }
    mock.restoreAll();
  });

  it('tool-call-only update_onboarding_state returns localized next-step reply and updated state', async () => {
    let call = 0;
    fetchMock.mock.mockImplementation(async (_url: string, init?: RequestInit) => {
      call += 1;
      const body = JSON.parse(String(init?.body)) as {
        response_format?: { type: string };
        messages?: { content: string }[];
      };
      if (call === 1) {
        return toolOnlyCompletion('Boulangerie Marie');
      }
      const userPayload = body.messages?.[body.messages.length - 1]?.content ?? '';
      if (body.response_format?.type === 'json_object') {
        const lines = JSON.parse(userPayload) as string[];
        return textCompletion(
          JSON.stringify({
            lines: lines.map((line) => `FR: ${line}`),
          })
        );
      }
      return textCompletion(`FR: ${userPayload.slice(0, 120)}`);
    });

    const result = await runOnboardingAiTurn({
      state: llmCompanyNameState(),
      messages: [
        { id: '1', role: 'assistant', content: 'Bonjour', createdAt: 1 },
        { id: '2', role: 'user', content: 'Boulangerie Marie', createdAt: 2 },
      ],
    });

    assert.equal(result.state.companyName, 'Boulangerie Marie');
    assert.equal(result.state.phase, 'what_you_sell');
    assert.ok(result.assistantMessage.trim().length > 0);
    assert.ok(result.assistantMessage.includes('FR:'));
    assert.ok(fetchMock.mock.callCount() >= 2);
  });

  it('choose_plan plan token uses scripted path without onboarding LLM chat', async () => {
    fetchMock.mock.mockImplementation(async (_url: string, init?: RequestInit) => {
      const body = JSON.parse(String(init?.body)) as {
        tools?: unknown[];
        response_format?: { type: string };
        messages?: { content: string }[];
      };
      if (body.tools?.length) {
        throw new Error('onboarding chat LLM must not run for choose_plan');
      }
      const userPayload = body.messages?.[body.messages.length - 1]?.content ?? '';
      if (body.response_format?.type === 'json_object') {
        const lines = JSON.parse(userPayload) as string[];
        return textCompletion(
          JSON.stringify({ lines: lines.map((line) => `FR: ${line}`) })
        );
      }
      return textCompletion(`FR: ${userPayload.slice(0, 120)}`);
    });

    const result = await runOnboardingAiTurn({
      state: {
        ...emptyOnboardingState(),
        chatLanguage: 'fr',
        phase: 'choose_plan',
      },
      messages: [
        {
          id: '1',
          role: 'user',
          content: onboardingPlanToken('free'),
          createdAt: 1,
        },
      ],
    });

    assert.equal(result.state.billingPlanId, 'free');
    assert.equal(result.state.phase, 'account_email');
    for (const call of fetchMock.mock.calls) {
      const body = JSON.parse(String((call.arguments[1] as RequestInit).body)) as {
        tools?: unknown[];
      };
      assert.equal(body.tools?.length ?? 0, 0);
    }
  });

  it('empty content with no tool calls still throws chat_empty_response', async () => {
    fetchMock.mock.mockImplementation(async () => textCompletion('   '));

    await assert.rejects(
      () =>
        runOnboardingAiTurn({
          state: llmCompanyNameState(),
          messages: [
            { id: '1', role: 'user', content: 'Boulangerie Marie', createdAt: 1 },
          ],
        }),
      (err: unknown) => {
        assert.ok(err instanceof OnboardingGenerationError);
        assert.equal(err.code, 'chat_empty_response');
        return true;
      }
    );
    assert.equal(fetchMock.mock.callCount(), 1);
  });
});