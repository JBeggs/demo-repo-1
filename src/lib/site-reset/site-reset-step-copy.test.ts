import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { siteResetStepLabel, siteResetStepStatus } from './site-reset-step-copy';

describe('site reset step copy', () => {
  it('appends short commit SHA to publishing label when present', () => {
    const label = siteResetStepLabel('publishing', { publishCommitSha: 'abcd1234ef56' });
    assert.match(label, /abcd123/);
  });

  it('marks only executed steps complete (not steps skipped by a stale run)', () => {
    assert.equal(
      siteResetStepStatus('claiming', 'waiting_vercel', false, {
        executedSteps: ['claiming'],
      }),
      'complete'
    );
    assert.equal(
      siteResetStepStatus('publishing', 'waiting_vercel', false, {
        executedSteps: ['claiming'],
      }),
      'upcoming'
    );
    assert.equal(
      siteResetStepStatus('publishing', 'waiting_vercel', false, {
        executedSteps: ['claiming', 'clearing_setup', 'publishing'],
        publishCommitSha: 'sha1234',
      }),
      'complete'
    );
    assert.equal(
      siteResetStepStatus('waiting_vercel', 'waiting_vercel', false, {
        executedSteps: ['claiming', 'publishing'],
      }),
      'current'
    );
  });
});