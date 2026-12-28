import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, it } from 'node:test';

const root = process.cwd();

function read(rel: string) {
  return readFileSync(path.join(root, rel), 'utf8');
}

describe('onboarding narrow viewport layout guards', () => {
  it('plan picker stacks billing interval toggle and wraps long copy', () => {
    const plans = read('src/components/onboarding/onboarding-selectable-plan-cards.tsx');
    const toggle = read('src/components/billing/plan-billing-interval-toggle.tsx');
    const wizard = read('src/lib/onboarding/wizard-selectable-option.ts');

    assert.ok(plans.includes('data-testid="onboarding-plan-picker"') || read(
      'src/components/onboarding/onboarding-terminal-wizard-view.tsx'
    ).includes('data-testid="onboarding-plan-picker"'));
    assert.ok(/flex-col gap-2 sm:flex-row/.test(plans));
    assert.ok(/\[overflow-wrap:anywhere\]/.test(plans));
    assert.ok(toggle.includes('w-full max-w-full min-w-0'));
    assert.ok(toggle.includes('flex w-full'));
    assert.ok(!wizard.includes('min-w-[4.5rem]'));
    assert.ok(wizard.includes('flex-1 basis-0'));
    assert.ok(wizard.includes('[overflow-wrap:anywhere]'));
  });

  it('terminal chrome and visual stage constrain width without clipping children', () => {
    const chrome = read('src/components/onboarding/onboarding-terminal-chrome.tsx');
    const stage = read('src/components/onboarding/onboarding-terminal-visual-stage.tsx');
    const card = read('src/components/onboarding/onboarding-terminal-wizard-view.tsx');

    assert.ok(chrome.includes('max-w-full'));
    assert.ok(chrome.includes('[overflow-wrap:anywhere]'));
    assert.ok(stage.includes('[overflow-wrap:anywhere]'));
    assert.ok(card.includes('data-testid="onboarding-chat-card"'));
    assert.ok(/min-w-0 max-w-full/.test(card));
  });

  it('embedded wizard panels do not add horizontal mx-4 inside padded stages', () => {
    const color = read('src/components/onboarding/onboarding-color-picker.tsx');
    const layout = read('src/components/onboarding/onboarding-layout-picker.tsx');
    const confirm = read('src/components/onboarding/onboarding-design-confirmation-bar.tsx');

    for (const src of [color, layout, confirm]) {
      assert.ok(src.includes('w-full min-w-0 max-w-full'));
      assert.ok(!src.includes('mx-4 mb-2'));
    }
  });

  it('optional extras scroll region blocks horizontal overflow', () => {
    const panel = read('src/components/onboarding/onboarding-optional-extras-panel.tsx');
    assert.ok(panel.includes('overflow-x-hidden'));
    assert.ok(panel.includes('onboarding-optional-extras-scroll'));
    assert.ok(/\[overflow-wrap:anywhere\]/.test(panel));
  });

  it('social login panels use min-w-0 and overflow-wrap guards', () => {
    const providers = read('src/components/onboarding/onboarding-social-providers.tsx');
    const confirm = read('src/components/onboarding/onboarding-social-confirm-panel.tsx');
    for (const src of [providers, confirm]) {
      assert.ok(src.includes('min-w-0'));
      assert.ok(src.includes('[overflow-wrap:anywhere]'));
    }
  });

  it('log, preview, and review overlays stay within viewport width', () => {
    const log = read('src/components/onboarding/onboarding-terminal-log-panel.tsx');
    const preview = read('src/components/onboarding/onboarding-terminal-preview-panel.tsx');
    const review = read('src/components/onboarding/onboarding-review-panel.tsx');

    assert.ok(log.includes('overflow-x-hidden'));
    assert.ok(preview.includes('overflow-x-hidden'));
    assert.ok(review.includes('overflow-x-hidden'));
  });

  it('review panel uses mobile section switcher and desktop tabs outside scroll padding', () => {
    const review = read('src/components/onboarding/onboarding-review-panel.tsx');
    const terminalCss = read('src/components/onboarding/onboarding-terminal.css');
    const app = read('src/components/onboarding/onboarding-app.tsx');
    assert.ok(review.includes('data-testid="onboarding-review-scroll"'));
    assert.ok(review.includes('data-testid="onboarding-review-mobile-section-nav"'));
    assert.ok(review.includes('data-testid="onboarding-review-mobile-section-select"'));
    assert.ok(review.includes('data-testid="onboarding-review-actions"'));
    assert.ok(review.includes('onboarding-review-viewport-shell'));
    assert.ok(review.includes('onboarding-review-scroll'));
    assert.ok(review.includes('REVIEW_FIELD_CONTROL_CLASS'));
    assert.ok(review.includes('text-base sm:text-sm'));
    assert.ok(terminalCss.includes('.onboarding-review-viewport-shell'));
    assert.ok(terminalCss.includes('.onboarding-review-scroll'));
    assert.ok(terminalCss.includes('flex: 1 1 0%'));
    assert.ok(terminalCss.includes('min-height: 0'));
    assert.ok(!terminalCss.includes('min-height: 9.375rem'));
    assert.ok(review.includes('data-testid="onboarding-review-launch-error"'));
    assert.ok(review.includes('role="alert"'));
    assert.ok(!review.includes('onboarding-review-actions') || !/onboarding-review-actions[\s\S]*role="alert"/.test(review));
    assert.ok(terminalCss.includes('var(--onboarding-vh'));
    assert.ok(terminalCss.includes("data-testid='onboarding-terminal-command-line'"));
    assert.ok(!terminalCss.match(/\.onboarding-terminal-root textarea,/));
    assert.ok(!review.includes('pb-28'));
    assert.ok(!review.includes('lg:sticky lg:top-0'));
    assert.ok(app.includes('screen === \'review\'') && /min-h-0 flex-1 flex flex-col overflow-hidden/.test(app));
  });
});