import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, it } from 'node:test';

const root = process.cwd();

function read(rel: string) {
  return readFileSync(path.join(root, rel), 'utf8');
}

describe('social onboarding narrow layout', () => {
  it('social provider and confirm panels constrain width at 320px', () => {
    const providers = read('src/components/onboarding/onboarding-social-providers.tsx');
    const confirm = read('src/components/onboarding/onboarding-social-confirm-panel.tsx');

    for (const src of [providers, confirm]) {
      assert.ok(src.includes('min-w-0'));
      assert.ok(src.includes('max-w-full'));
      assert.ok(src.includes('[overflow-wrap:anywhere]'));
    }

    assert.ok(providers.includes('data-testid="onboarding-social-providers"'));
    assert.ok(providers.includes('flex-col gap-2 sm:flex-row sm:flex-wrap'));
    assert.ok(confirm.includes('data-testid="onboarding-social-confirm-panel"'));
  });

  it('account_email social providers render inside the scrollable visual stage', () => {
    const wizard = read('src/components/onboarding/onboarding-terminal-wizard-view.tsx');
    const stage = read('src/components/onboarding/onboarding-terminal-visual-stage.tsx');

    assert.ok(stage.includes('onboarding-terminal-stage-scroll'));
    assert.ok(stage.includes('overflow-y-auto'));
    assert.ok(wizard.includes("state.phase === 'account_email' && !browsingHistory"));
    assert.ok(wizard.includes('<OnboardingTerminalVisualStage'));
    const emailStageStart = wizard.indexOf("state.phase === 'account_email' && !browsingHistory");
    const providersInStage = wizard.indexOf('<OnboardingSocialProviders', emailStageStart);
    const stageClose = wizard.indexOf('</OnboardingTerminalVisualStage>', emailStageStart);
    assert.ok(providersInStage > emailStageStart);
    assert.ok(stageClose > providersInStage);
  });

  it('hides social provider buttons during social profile edit mode', () => {
    const wizard = read('src/components/onboarding/onboarding-terminal-wizard-view.tsx');
    assert.ok(wizard.includes('!state.socialProfileEditMode'));
    assert.ok(wizard.includes('<OnboardingSocialProviders'));
    const guardIdx = wizard.indexOf('!state.socialProfileEditMode');
    const providersIdx = wizard.indexOf('<OnboardingSocialProviders', guardIdx);
    assert.ok(providersIdx > guardIdx);
  });
});