import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';

describe('terminal log panel clone affordance', () => {
  it('exposes Clone a site on narrow and desktop in the chat log panel', () => {
    const src = readFileSync('src/components/onboarding/onboarding-terminal-log-panel.tsx', 'utf8');
    assert.match(src, /data-testid="onboarding-clone-site-mobile"/);
    assert.match(src, /data-testid="onboarding-clone-site"/);
    assert.match(src, /sm:inline-flex/);
    assert.match(src, /showCloneSite\s*&&\s*onCloneSite/);
  });

  it('review panel footer exposes Clone a site next to launch', () => {
    const src = readFileSync('src/components/onboarding/onboarding-review-panel.tsx', 'utf8');
    assert.match(src, /data-testid="onboarding-review-clone-site"/);
    assert.match(src, /showCloneSite\s*&&\s*onCloneSite/);
  });
});

describe('onboarding entry skips first-visit walkthrough', () => {
  it('lands on the wizard on first visit', () => {
    const src = readFileSync('src/components/onboarding/onboarding-entry.tsx', 'utf8');
    assert.match(src, /setView\(\{ kind: 'wizard' \}\)/);
    assert.doesNotMatch(src, /kind: 'walkthrough', mode: 'first-visit'/);
  });
});