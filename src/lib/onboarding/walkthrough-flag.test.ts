import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  markWalkthroughSeen,
  saveWalkthroughLanguage,
  walkthroughLanguage,
  walkthroughSeen,
  WALKTHROUGH_STORAGE_KEY,
} from './walkthrough-flag';

function memoryStorage() {
  const m = new Map<string, string>();
  return {
    getItem: (k: string) => (m.has(k) ? (m.get(k) as string) : null),
    setItem: (k: string, v: string) => void m.set(k, v),
  };
}

describe('walkthrough show-once flag', () => {
  it('uses the agreed key', () => {
    assert.equal(WALKTHROUGH_STORAGE_KEY, 'sb_walkthrough_v1');
  });
  it('is unseen until skipped or completed', () => {
    const s = memoryStorage();
    assert.equal(walkthroughSeen(s), false);
    markWalkthroughSeen(s, 'skipped');
    assert.equal(walkthroughSeen(s), true);
    assert.equal(JSON.parse(s.getItem(WALKTHROUGH_STORAGE_KEY) as string).exit, 'skipped');
  });
  it('records completion', () => {
    const s = memoryStorage();
    markWalkthroughSeen(s, 'completed');
    assert.equal(JSON.parse(s.getItem(WALKTHROUGH_STORAGE_KEY) as string).exit, 'completed');
  });
});

describe('walkthrough language memory', () => {
  it('is null until a language is picked', () => {
    const s = memoryStorage();
    assert.equal(walkthroughLanguage(s), null);
  });
  it('remembers a language picked before any exit without marking the walkthrough seen', () => {
    const s = memoryStorage();
    saveWalkthroughLanguage(s, 'xh');
    assert.equal(walkthroughLanguage(s), 'xh');
    assert.equal(walkthroughSeen(s), false);
  });
  it('keeps the language when the walkthrough is skipped or finished', () => {
    const s = memoryStorage();
    saveWalkthroughLanguage(s, 'zu');
    markWalkthroughSeen(s, 'completed', 'zu');
    assert.equal(walkthroughSeen(s), true);
    assert.equal(walkthroughLanguage(s), 'zu');
    assert.equal(JSON.parse(s.getItem(WALKTHROUGH_STORAGE_KEY) as string).exit, 'completed');
  });
  it('keeps the exit when the language changes later (reopen or wizard)', () => {
    const s = memoryStorage();
    markWalkthroughSeen(s, 'skipped', 'af');
    saveWalkthroughLanguage(s, 'xh');
    const rec = JSON.parse(s.getItem(WALKTHROUGH_STORAGE_KEY) as string);
    assert.equal(rec.exit, 'skipped');
    assert.equal(rec.lang, 'xh');
    assert.equal(walkthroughSeen(s), true);
  });
  it('reads old records without a language as seen, with no remembered language', () => {
    const s = memoryStorage();
    s.setItem(WALKTHROUGH_STORAGE_KEY, '{"exit":"skipped","at":"e2e-fixture"}');
    assert.equal(walkthroughSeen(s), true);
    assert.equal(walkthroughLanguage(s), null);
    saveWalkthroughLanguage(s, 'af');
    assert.equal(walkthroughSeen(s), true);
  });
  it('ignores an unsupported stored language', () => {
    const s = memoryStorage();
    s.setItem(WALKTHROUGH_STORAGE_KEY, '{"exit":"completed","lang":"fr"}');
    assert.equal(walkthroughLanguage(s), null);
  });
});
