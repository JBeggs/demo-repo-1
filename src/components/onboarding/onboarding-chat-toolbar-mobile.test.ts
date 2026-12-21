import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';

describe('OnboardingChatToolbar mobile clone affordance', () => {
  it('shows a short assistant title on narrow viewports', () => {
    const src = readFileSync('src/components/onboarding/onboarding-chat-toolbar.tsx', 'utf8');
    assert.match(src, /assistantTitleMobile[\s\S]*whitespace-nowrap[\s\S]*sm:hidden/);
    assert.match(src, /assistantTitle[\s\S]*hidden[\s\S]*sm:inline/);
    assert.match(src, /Sparkles[\s\S]*hidden[\s\S]*sm:block/);
    assert.match(src, /max-\[380px\]:gap-0\.5/);
  });
  it('exposes Clone a site on narrow viewports with a dedicated mobile control', () => {
    const src = readFileSync('src/components/onboarding/onboarding-chat-toolbar.tsx', 'utf8');
    assert.match(src, /data-testid="onboarding-clone-site-mobile"[\s\S]*sm:hidden/);
    assert.match(src, /data-testid="onboarding-clone-site"[\s\S]*hidden[\s\S]*sm:inline-flex/);
    assert.doesNotMatch(
      src,
      /onCloneSite[\s\S]*className="hidden min-h-11 whitespace-nowrap gap-1\.5 text-xs sm:inline-flex"(?![\s\S]*onboarding-clone-site-mobile)/
    );
  });

  it('only renders clone controls when showCloneSite is true and onCloneSite is set', () => {
    const src = readFileSync('src/components/onboarding/onboarding-chat-toolbar.tsx', 'utf8');
    assert.match(src, /showCloneSite\s*&&\s*onCloneSite/);
    assert.match(src, /showCloneSite\s*=\s*false/);
    assert.match(src, /data-testid="onboarding-clone-site-mobile"/);
    assert.match(src, /data-testid="onboarding-clone-site"/);
    const gatedBlock = src.match(
      /\{!siteLaunched && showCloneSite && onCloneSite && \([\s\S]*?onboarding-clone-site-mobile[\s\S]*?onboarding-clone-site[\s\S]*?\)\s*\}/
    );
    assert.ok(gatedBlock, 'expected clone buttons inside showCloneSite gate');
  });

  it('review panel footer exposes Clone a site next to launch', () => {
    const src = readFileSync('src/components/onboarding/onboarding-review-panel.tsx', 'utf8');
    assert.match(src, /data-testid="onboarding-review-clone-site"/);
    assert.match(src, /showCloneSite\s*&&\s*onCloneSite/);
  });
});