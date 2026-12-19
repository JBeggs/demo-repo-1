import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  cursorRunFinishedOk,
  cursorRunStillRunning,
  defaultCursorAgentModelIds,
  listCursorArtifactItems,
  normalizeCursorRunPayload,
  resolveCursorAgentModelId,
} from './cursor-cloud-agents';

describe('cursor cloud agents parsing', () => {
  it('reads nested run status from get_run payloads', () => {
    const parsed = normalizeCursorRunPayload({
      run: { id: 'run-1', status: 'RUNNING', result: 'Working' },
    });
    assert.equal(parsed.status, 'RUNNING');
    assert.equal(parsed.id, 'run-1');
  });

  it('reads flat run payloads', () => {
    const parsed = normalizeCursorRunPayload({ id: 'run-2', status: 'FINISHED' });
    assert.equal(parsed.status, 'FINISHED');
  });

  it('reads run error payloads', () => {
    const parsed = normalizeCursorRunPayload({
      run: { status: 'ERROR', error: { message: 'worker failed' } },
    });
    assert.equal(parsed.status, 'ERROR');
    assert.match(parsed.error || '', /worker failed/);
  });

  it('normalizes artifact list item path fields', () => {
    const items = listCursorArtifactItems([
      { name: 'artifacts/onboarding-brand/shop-logo-1.png' },
      { file: 'artifacts/onboarding-brand/shop-logo-2.png' },
      { path: 'artifacts/onboarding-brand/shop-logo-3.png' },
    ]);
    assert.equal(items.length, 3);
    assert.ok(items.every((i) => i.path?.includes('shop-logo')));
  });

  it('classifies running and finished statuses', () => {
    assert.ok(cursorRunStillRunning('RUNNING'));
    assert.ok(cursorRunFinishedOk('FINISHED'));
    assert.ok(cursorRunFinishedOk('SUCCEEDED'));
    assert.ok(!cursorRunFinishedOk('ERROR'));
  });

  it('uses a single composer-2.5 model path', () => {
    const prev = process.env.CURSOR_MODEL_ID;
    delete process.env.CURSOR_MODEL_ID;
    assert.equal(resolveCursorAgentModelId(), 'composer-2.5');
    assert.deepEqual(defaultCursorAgentModelIds(), ['composer-2.5']);
    process.env.CURSOR_MODEL_ID = 'custom-model';
    assert.equal(resolveCursorAgentModelId(), 'custom-model');
    if (prev === undefined) delete process.env.CURSOR_MODEL_ID;
    else process.env.CURSOR_MODEL_ID = prev;
  });
});