import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, it } from 'node:test';

const pickerPath = path.join(
  process.cwd(),
  'src/components/onboarding/onboarding-brand-image-picker.tsx'
);
const visualStagePath = path.join(
  process.cwd(),
  'src/components/onboarding/onboarding-terminal-visual-stage.tsx'
);
const wizardPath = path.join(
  process.cwd(),
  'src/components/onboarding/onboarding-terminal-wizard-view.tsx'
);
const terminalCssPath = path.join(
  process.cwd(),
  'src/components/onboarding/onboarding-terminal.css'
);
const promptPath = path.join(
  process.cwd(),
  'src/components/onboarding/onboarding-terminal-prompt.tsx'
);
const optionalExtrasPath = path.join(
  process.cwd(),
  'src/components/onboarding/onboarding-optional-extras-panel.tsx'
);
const reviewPanelPath = path.join(
  process.cwd(),
  'src/components/onboarding/onboarding-review-panel.tsx'
);

describe('visual picker mobile scroll layout', () => {
  it('banner and logo grids scroll with the visual stage, not a nested max-height trap', () => {
    const picker = readFileSync(pickerPath, 'utf8');
    assert.ok(picker.includes('data-testid="onboarding-brand-image-picker"'));
    assert.ok(picker.includes("'onboarding-banner-image-grid'"));
    assert.ok(picker.includes("'onboarding-logo-image-grid'"));
    assert.ok(!picker.includes('max-h-[min(50vh'));
    assert.ok(!/banner[\s\S]*overflow-y-auto/.test(picker));
  });

  it('visual stage exposes a single flex-1 scroll region aligned to the top', () => {
    const stage = readFileSync(visualStagePath, 'utf8');
    assert.ok(stage.includes("'onboarding-visual-stage-scroll'"));
    assert.ok(stage.includes('justify-start'));
    assert.ok(/flex min-h-0 flex-1 flex-col justify-start overflow-y-auto/.test(stage));
    assert.ok(!stage.includes('justify-center'));
    assert.ok(!stage.includes('h-full'));
  });

  it('terminal wizard keeps the chat card height-constrained for visual pickers', () => {
    const wizard = readFileSync(wizardPath, 'utf8');
    assert.ok(/flex min-h-0[\s\S]*flex-1 flex-col[\s\S]*overflow-hidden/.test(wizard));
    assert.ok(wizard.includes('OnboardingTerminalVisualStage'));
    assert.ok(wizard.includes('OnboardingBrandImagePicker'));
    assert.ok(wizard.includes('OnboardingLayoutPicker'));
  });

  it('optional extras uses a flex footer sibling and top-aligned scroll (no sticky overlap)', () => {
    const panel = readFileSync(optionalExtrasPath, 'utf8');
    const wizard = readFileSync(wizardPath, 'utf8');
    assert.ok(panel.includes('data-testid="onboarding-optional-extras-scroll"'));
    assert.ok(panel.includes('data-testid="onboarding-optional-extras-actions"'));
    assert.ok(!panel.includes('sticky bottom-0'));
    assert.ok(panel.includes('shrink-0 border-t'));
    assert.ok(!panel.includes('justify-center py-16'));
    assert.ok(wizard.includes('showPrompt={'));
    assert.ok(
      wizard.includes("state.phase !== 'optional_extras'") &&
        wizard.includes("state.phase !== 'feature_consent'")
    );
  });

  it('final review panel avoids sticky tab bleed and uses mobile section navigation', () => {
    const review = readFileSync(reviewPanelPath, 'utf8');
    assert.ok(review.includes('ReviewMobileSectionNav'));
    assert.ok(review.includes('onboarding-review-mobile-section-select'));
    assert.ok(review.includes('onboarding-review-section-prev'));
    assert.ok(review.includes('onboarding-review-section-next'));
    assert.ok(review.includes('ChevronLeft'));
    assert.ok(review.includes('onboarding-review-mobile-section-nav'));
    assert.ok(/data-testid="onboarding-review-scroll"[\s\S]*ReviewMobileSectionNav/.test(review));
    assert.ok(!review.includes('lg:sticky lg:top-0'));
    assert.ok(review.includes('sr-only lg:hidden'));
    assert.ok(review.includes('hidden shrink-0 border-b'));
  });

  it('compact composer scroll uses flex-start, not justify-center with overflow-y-auto', () => {
    const css = readFileSync(terminalCssPath, 'utf8');
    const prompt = readFileSync(promptPath, 'utf8');
    assert.ok(
      /\.onboarding-terminal-composer-stage[\s\S]*justify-content:\s*flex-start/.test(css)
    );
    assert.ok(/overflow-y:\s*auto/.test(css));
    assert.ok(prompt.includes("compact ? 'min-h-0 justify-start py-0' : 'justify-center py-16'"));
    assert.ok(!/justify-center[\s\S]*overflow-y-auto/.test(prompt));
  });
});