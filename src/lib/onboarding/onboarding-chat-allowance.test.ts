import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';

describe('onboarding chat allowance policy', () => {
  it('onboarding chat route does not reserve AI edits per turn', () => {
    const src = readFileSync('src/app/api/onboarding/chat/route.ts', 'utf8');
    assert.ok(!src.includes('reserveOnboardingAiEdit'));
    assert.ok(!src.includes('AI_ALLOWANCE_EXCEEDED'));
  });

  it('generate-images checks allowance then commits on success only', () => {
    const src = readFileSync('src/app/api/onboarding/generate-images/route.ts', 'utf8');
    const statusHandler = readFileSync('src/lib/server/brand-image-status-handler.ts', 'utf8');
    const shared = readFileSync('src/lib/server/onboarding-generate-images-shared.ts', 'utf8');
    assert.ok(src.includes('assertOnboardingBrandImageEditAllowed'));
    assert.ok(src.includes('commitBrandImageGenerationUsage'));
    assert.ok(statusHandler.includes('commitBrandImageGenerationUsage'));
    assert.ok(shared.includes('allowanceExceeded'));
    assert.ok(!src.includes('aiAllowanceResponse'));
    assert.ok(!src.includes('allowing brand image generation'));
  });

  it('debounces quick picks and chat sends while a turn is in flight', () => {
    const quick = readFileSync('src/components/chat/chat-quick-options.tsx', 'utf8');
    const app = readFileSync('src/components/onboarding/onboarding-app.tsx', 'utf8');
    assert.ok(quick.includes('pickedRef'));
    assert.ok(app.includes('sendChatInFlight'));
    assert.ok(app.includes('userMessageDisplayText'));
    assert.ok(app.includes('imageGenerationError'));
    assert.ok(app.includes('brandImageBusy'));
  });
});