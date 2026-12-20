import assert from 'node:assert/strict';
import { describe, it, beforeEach, afterEach } from 'node:test';
import { mkdtemp, rm } from 'fs/promises';
import path from 'path';
import os from 'os';
import { emptyOnboardingState } from '@/lib/onboarding/types';
import {
  loadOnboardingDraftFromDisk,
  saveOnboardingDraft,
} from './onboarding-draft-store';

describe('onboarding draft store', () => {
  let tmpDir: string;
  let priorDraftDir: string | undefined;

  beforeEach(async () => {
    tmpDir = await mkdtemp(path.join(os.tmpdir(), 'onboarding-draft-'));
    priorDraftDir = process.env.ONBOARDING_DRAFT_DIR;
    process.env.ONBOARDING_DRAFT_DIR = tmpDir;
    delete process.env.VERCEL;
    delete process.env.ONBOARDING_DRAFT_PATH;
  });

  afterEach(async () => {
    if (priorDraftDir === undefined) delete process.env.ONBOARDING_DRAFT_DIR;
    else process.env.ONBOARDING_DRAFT_DIR = priorDraftDir;
    await rm(tmpDir, { recursive: true, force: true });
  });

  it('round-trips a slim draft on disk', async () => {
    const state = {
      ...emptyOnboardingState(),
      phase: 'logo' as const,
      companyName: 'Karoo Honey',
      generatedLogoCandidates: [`data:image/png;base64,${'x'.repeat(50_000)}`],
    };
    const result = await saveOnboardingDraft({
      sessionToken: 'test-session-a',
      state,
      messages: [{ id: 'm1', role: 'assistant', content: 'hi', createdAt: Date.now() }],
      screen: 'chat',
    });
    assert.equal(result.persisted.disk, true);
    const loaded = await loadOnboardingDraftFromDisk('test-session-a');
    assert.ok(loaded?.state.companyName === 'Karoo Honey');
    assert.equal(loaded?.state.generatedLogoCandidates, undefined);
    assert.equal(loaded?.state.generatedLogoCandidatesCount, 1);
  });

  it('isolates drafts per session token', async () => {
    await saveOnboardingDraft({
      sessionToken: 'browser-a',
      state: { ...emptyOnboardingState(), companyName: 'Shop A', phase: 'company_name' },
      messages: [],
      screen: 'chat',
    });
    await saveOnboardingDraft({
      sessionToken: 'browser-b',
      state: { ...emptyOnboardingState(), companyName: 'Shop B', phase: 'account_email' },
      messages: [{ id: '1', role: 'assistant', content: 'email?', createdAt: 1 }],
      screen: 'chat',
    });
    const a = await loadOnboardingDraftFromDisk('browser-a');
    const b = await loadOnboardingDraftFromDisk('browser-b');
    assert.equal(a?.state.companyName, 'Shop A');
    assert.equal(b?.state.companyName, 'Shop B');
    assert.notEqual(a?.state.companyName, b?.state.companyName);
  });

  it('returns warnings instead of throwing when disk write fails', async () => {
    const { writeFile } = await import('fs/promises');
    const blocker = path.join(tmpDir, 'blocker-file');
    await writeFile(blocker, 'not-a-directory');
    process.env.ONBOARDING_DRAFT_DIR = blocker;
    const result = await saveOnboardingDraft({
      sessionToken: 'x',
      state: { ...emptyOnboardingState(), companyName: 'Test' },
      messages: [],
      screen: 'chat',
    });
    assert.equal(result.persisted.disk, false);
    assert.ok(result.warnings.includes('draft_disk_unavailable'));
    assert.ok(result.updatedAt);
  });
});