import test from 'node:test';
import assert from 'node:assert/strict';
import { repoUrlForTarget } from './platform-change-request-store';

test('repoUrlForTarget maps known repos', () => {
  assert.match(repoUrlForTarget('site-builder-testing'), /site-builder-testing/);
  assert.match(repoUrlForTarget('site-builder-new'), /site-builder-new/);
});