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
});