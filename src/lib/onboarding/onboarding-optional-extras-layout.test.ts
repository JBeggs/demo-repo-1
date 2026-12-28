import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, it } from 'node:test';

const panelPath = path.join(
  process.cwd(),
  'src/components/onboarding/onboarding-optional-extras-panel.tsx'
);
const wizardPath = path.join(
  process.cwd(),
  'src/components/onboarding/onboarding-terminal-wizard-view.tsx'
);
const appPath = path.join(process.cwd(), 'src/components/onboarding/onboarding-app.tsx');

describe('optional extras panel layout', () => {
  it('panel scroll region and sticky actions are wired for constrained card height', () => {
    const panel = readFileSync(panelPath, 'utf8');
    assert.ok(panel.includes('data-testid="onboarding-optional-extras"'));
    assert.ok(panel.includes('data-testid="onboarding-optional-extras-scroll"'));
    assert.ok(panel.includes('data-testid="onboarding-optional-extras-continue"'));
    assert.ok(panel.includes('data-optional-extra-last'));
    assert.ok(/min-h-0 min-w-0 flex-1[\s\S]*overflow-y-auto/.test(panel));
    assert.ok(panel.includes('data-testid="onboarding-optional-extras-actions"'));
    assert.ok(panel.includes('onboarding-optional-extras-actions'));
    assert.ok(!panel.includes('sticky bottom-0'));
    assert.ok(/min-h-11/.test(panel));
    assert.ok(panel.includes('justify-start'));
    assert.ok(panel.includes('--terminal-fg'));
  });

  it('terminal wizard constrains height so optional extras scrolls inside the viewport', () => {
    const wizard = readFileSync(wizardPath, 'utf8');
    const app = readFileSync(appPath, 'utf8');
    assert.ok(wizard.includes('flex min-h-0 flex-1 flex-col gap-0 overflow-hidden'));
    assert.ok(
      wizard.includes("state.phase === 'optional_extras'") ||
        wizard.includes("state.phase === 'feature_consent'")
    );
    assert.ok(wizard.includes('OnboardingTerminalWizardView'));
    assert.ok(app.includes('OnboardingTerminalWizardView'));
    assert.ok(!wizard.includes('max-h-[min(32vh,240px)] shrink-0'));
  });
});