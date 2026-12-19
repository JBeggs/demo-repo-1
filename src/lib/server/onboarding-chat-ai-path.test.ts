import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { emptyOnboardingState } from '@/lib/onboarding/types';
import { onboardingChatUsesLlm } from './onboarding-chat-ai-path';
import { readFileSync } from 'node:fs';

describe('onboarding generation paths', () => {
  it('uses scripted chat for en and LLM for other picker languages', () => {
    const base = {
      ...emptyOnboardingState(),
      email: 'owner@example.com',
      password: 'stored',
      phase: 'company_name' as const,
    };
    assert.equal(onboardingChatUsesLlm({ ...base, chatLanguage: 'en' }), false);
    assert.equal(onboardingChatUsesLlm({ ...base, chatLanguage: 'other' }), true);
  });

  it('onboarding-ai has no silent scripted fallback on LLM path', () => {
    const src = readFileSync('src/lib/server/onboarding-ai.ts', 'utf8');
    assert.ok(!src.includes('usedAi'));
    assert.ok(!/catch\s*\{[\s\S]*runScriptedOnboardingTurn/.test(src));
    assert.ok(src.includes('onboardingChatUsesLlm'));
    assert.ok(src.includes('OnboardingGenerationError'));
  });
});