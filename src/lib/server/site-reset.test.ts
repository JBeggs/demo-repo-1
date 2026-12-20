import assert from 'node:assert/strict';
import { describe, it, beforeEach, afterEach } from 'node:test';
import { writeFile, readFile } from 'fs/promises';
import path from 'path';
import { SITE_RESET_FEE_ZAR, SITE_RESET_PRICING_COPY } from '@/config/site-reset';
import {
  mockApproveSiteReset,
  mockSiteResetTasksForTests,
  markSiteResetApplied,
  OWNER_SITE_RESET_APPLIED_PATH,
  requestSiteResetTask,
  isSiteResetPending,
  isSiteResetApproved,
} from './site-reset-tasks';
import { runSiteResetWorkflow } from './run-site-reset-workflow';
import {
  clearSiteResetProgress,
  readSiteResetProgress,
  writeSiteResetProgress,
} from './site-reset-progress';
import { SiteResetExecutionError } from './site-reset-execution-error';

const ROOT = process.cwd();
const CONFIG_PATH = path.join(ROOT, 'site-config.json');
const PREV_GITHUB_TOKEN = process.env.GITHUB_TOKEN;
const PREV_GITHUB_REPO = process.env.GITHUB_REPO;

const sampleConfig = {
  version: 1,
  configured: true,
  companyId: 'a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11',
  companySlug: 'demo-bakery',
  billingPlanId: 'start',
  name: 'Demo Bakery',
  layout: 'modern',
  brandColor: '#112233',
  logoUrl: 'https://example.com/logo.png',
  description: 'Test bakery',
  contact: { email: 'test@example.com' },
  productRefs: [],
};

describe('paid site reset', () => {
  beforeEach(async () => {
    process.env.NEXT_PUBLIC_MOCK_API = 'true';
    process.env.GITHUB_TOKEN = 'mock-token';
    process.env.GITHUB_REPO = 'JBeggs/site-builder-testing';
    mockSiteResetTasksForTests().length = 0;
    await clearSiteResetProgress('a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11');
    await writeFile(CONFIG_PATH, JSON.stringify(sampleConfig, null, 2) + '\n', 'utf8');
  });

  it('pricing copy states R500 once-off', () => {
    assert.equal(SITE_RESET_FEE_ZAR, 500);
    assert.ok(SITE_RESET_PRICING_COPY.includes('500'));
    assert.ok(SITE_RESET_PRICING_COPY.includes('once-off'));
  });

  it('request creates pending task and blocks duplicate pending', async () => {
    const first = await requestSiteResetTask({
      accessToken: 'tok',
      companyId: 'a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11',
      removeProducts: false,
      companySlug: 'demo-bakery',
    });
    assert.equal(first.ok, true);
    assert.equal(first.created, true);
    assert.ok(isSiteResetPending(first.task ?? null));

    const second = await requestSiteResetTask({
      accessToken: 'tok',
      companyId: 'a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11',
      removeProducts: true,
      companySlug: 'demo-bakery',
    });
    assert.equal(second.created, false);
    assert.equal(mockSiteResetTasksForTests().length, 1);
  });

  it('approved task runs workflow once (idempotent claim)', async () => {
    const { task } = await requestSiteResetTask({
      accessToken: 'tok',
      companyId: 'a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11',
      removeProducts: false,
      companySlug: 'demo-bakery',
    });
    assert.ok(task);
    const approvedRow = mockApproveSiteReset('a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11');
    assert.ok(approvedRow);
    assert.ok(isSiteResetApproved({ ...approvedRow! }));

    const approved = mockSiteResetTasksForTests().find((t) => t.id === task!.id)!;

    const outcome1 = await runSiteResetWorkflow({
      accessToken: 'tok',
      companyId: 'a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11',
      task: { ...approved },
    });
    assert.equal(outcome1, 'complete');

    const progress = await readSiteResetProgress('a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11');
    assert.ok(progress?.publishCommitSha?.startsWith('mock-merged-'));
    assert.ok(progress?.executedSteps?.includes('claiming'));
    assert.ok(progress?.executedSteps?.includes('publishing'));

    const raw = await readFile(CONFIG_PATH, 'utf8');
    const parsed = JSON.parse(raw) as { configured: boolean };
    assert.equal(parsed.configured, false, 'mock reset writes local site-config stub for onboarding');

    const after = mockSiteResetTasksForTests().find((t) => t.id === task!.id)!;
    assert.equal(after.metadata.reset_applied, true);

    const outcome2 = await runSiteResetWorkflow({
      accessToken: 'tok',
      companyId: 'a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11',
      task: after,
    });
    assert.equal(outcome2, 'complete');
    const raw2 = await readFile(CONFIG_PATH, 'utf8');
    const parsed2 = JSON.parse(raw2) as { configured: boolean };
    assert.equal(parsed2.configured, false);
  });

  it('markSiteResetApplied claims only the requested task id', async () => {
    const { task: taskA } = await requestSiteResetTask({
      accessToken: 'tok',
      companyId: 'a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11',
      removeProducts: false,
      companySlug: 'demo-bakery',
    });
    assert.ok(taskA);
    mockApproveSiteReset('a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11');
    const claimA = await markSiteResetApplied(
      'tok',
      'a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11',
      taskA.id
    );
    assert.equal(claimA.ok, true);
    if (!claimA.ok) throw new Error('expected claim');
    assert.equal(claimA.alreadyApplied, false);
    assert.equal(claimA.task.id, taskA.id);

    await writeFile(CONFIG_PATH, JSON.stringify(sampleConfig, null, 2) + '\n', 'utf8');
    const { task: taskB } = await requestSiteResetTask({
      accessToken: 'tok',
      companyId: 'a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11',
      removeProducts: false,
      companySlug: 'demo-bakery',
    });
    assert.ok(taskB);
    assert.notEqual(taskB.id, taskA.id);
    mockApproveSiteReset('a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11');

    const claimB = await markSiteResetApplied(
      'tok',
      'a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11',
      taskB.id
    );
    assert.equal(claimB.ok, true);
    if (!claimB.ok) throw new Error('expected claim');
    assert.equal(claimB.task.id, taskB.id);
    assert.equal(claimB.alreadyApplied, false);
  });

  it('fails when task is already applied but the live site is still published', async () => {
    const { task } = await requestSiteResetTask({
      accessToken: 'tok',
      companyId: 'a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11',
      removeProducts: false,
      companySlug: 'demo-bakery',
    });
    assert.ok(task);
    mockApproveSiteReset('a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11');
    const approved = mockSiteResetTasksForTests().find((t) => t.id === task!.id)!;

    await markSiteResetApplied('tok', 'a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11', task.id);

    await assert.rejects(
      () =>
        runSiteResetWorkflow({
          accessToken: 'tok',
          companyId: 'a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11',
          task: { ...approved, metadata: { ...approved.metadata, reset_applied: true } },
        }),
      (err: unknown) => {
        assert.ok(err instanceof SiteResetExecutionError);
        assert.match(err.userMessage, /still published/);
        return true;
      }
    );

    const progress = await readSiteResetProgress('a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11');
    assert.equal(progress?.step, 'failed');
  });

  it('runs side effects for a new task after clearing stale progress from an older task', async () => {
    const { task: oldTask } = await requestSiteResetTask({
      accessToken: 'tok',
      companyId: 'a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11',
      removeProducts: false,
      companySlug: 'demo-bakery',
    });
    assert.ok(oldTask);
    await writeSiteResetProgress('a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11', {
      taskId: oldTask.id,
      step: 'waiting_vercel',
      removeProducts: false,
      publishCommitSha: 'stale-sha',
      executedSteps: ['claiming'],
      updatedAt: Date.now(),
    });

    const oldRow = mockSiteResetTasksForTests().find((t) => t.id === oldTask.id)!;
    oldRow.status = 'done';
    oldRow.metadata.approved = true;
    oldRow.metadata.reset_applied = true;

    const { task: newTask } = await requestSiteResetTask({
      accessToken: 'tok',
      companyId: 'a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11',
      removeProducts: false,
      companySlug: 'demo-bakery',
    });
    assert.ok(newTask);
    assert.notEqual(newTask.id, oldTask.id);
    mockApproveSiteReset('a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11');
    const approvedNew = mockSiteResetTasksForTests().find((t) => t.id === newTask.id)!;

    const outcome = await runSiteResetWorkflow({
      accessToken: 'tok',
      companyId: 'a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11',
      task: { ...approvedNew },
    });
    assert.equal(outcome, 'complete');
    const progress = await readSiteResetProgress('a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11');
    assert.equal(progress?.taskId, newTask.id);
    assert.ok(progress?.publishCommitSha?.startsWith('mock-merged-'));
    assert.notEqual(progress?.publishCommitSha, 'stale-sha');
  });
});

describe('site reset claim API body', () => {
  const prevMock = process.env.NEXT_PUBLIC_MOCK_API;
  const prevApi = process.env.NEXT_PUBLIC_API_URL;

  beforeEach(() => {
    delete process.env.NEXT_PUBLIC_MOCK_API;
    delete process.env.MOCK_API;
    process.env.NEXT_PUBLIC_API_URL = 'https://api.test';
  });

  afterEach(() => {
    process.env.NEXT_PUBLIC_MOCK_API = prevMock;
    process.env.NEXT_PUBLIC_API_URL = prevApi;
  });

  it('markSiteResetApplied POST includes task_id in JSON body', async () => {
    const taskId = 'b0eebc99-9c0b-4ef8-bb6d-6bb9bd380a12';
    let postedBody = '';
    const originalFetch = globalThis.fetch;
    globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      if (url.includes(OWNER_SITE_RESET_APPLIED_PATH)) {
        postedBody = String(init?.body ?? '');
        return new Response(
          JSON.stringify({
            id: taskId,
            kind: 'site_reset',
            status: 'done',
            metadata: { fee_zar: 500, approved: true, reset_applied: false },
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        );
      }
      throw new Error(`unexpected fetch ${url}`);
    }) as typeof fetch;

    const res = await markSiteResetApplied('t', 'c', taskId);
    globalThis.fetch = originalFetch;

    assert.deepEqual(JSON.parse(postedBody), { task_id: taskId });
    assert.equal(res.ok, true);
    if (!res.ok) throw new Error('expected ok');
    assert.equal(res.task.id, taskId);
  });
});