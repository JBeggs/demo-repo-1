import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, it } from 'node:test';

const panelPath = path.join(
  process.cwd(),
  'src/components/onboarding/onboarding-optional-extras-panel.tsx'
);
const appPath = path.join(process.cwd(), 'src/components/onboarding/onboarding-app.tsx');

describe('optional extras panel layout', () => {
  it('panel scroll region and sticky actions are wired for constrained card height', () => {
    const panel = readFileSync(panelPath, 'utf8');
    assert.ok(panel.includes('data-testid="onboarding-optional-extras"'));
    assert.ok(panel.includes('data-testid="onboarding-optional-extras-scroll"'));
    assert.ok(panel.includes('data-testid="onboarding-optional-extras-continue"'));
    assert.ok(panel.includes('data-optional-extra-last'));
    assert.ok(/min-h-\[11rem\] flex-1 overflow-y-auto/.test(panel));
    assert.ok(/sticky bottom-0/.test(panel));
    assert.ok(/min-h-11/.test(panel));
  });

  it('chat card shrinks message list during optional extras so the grid can scroll', () => {
    const app = readFileSync(appPath, 'utf8');
    assert.ok(app.includes('flex min-h-0 flex-1 flex-col gap-0 overflow-hidden'));
    assert.ok(app.includes("state.phase === 'optional_extras'"));
    assert.ok(app.includes('max-h-[min(16svh,110px)]'));
    assert.ok(app.includes('sm:max-h-[min(28svh,200px)]'));
    assert.ok(!app.includes('max-h-[min(32vh,240px)] shrink-0'));
  });
});