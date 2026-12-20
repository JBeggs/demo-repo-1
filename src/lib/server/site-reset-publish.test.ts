import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  publishSiteResetConfigToRepository,
  siteResetGithubNotConfiguredUserMessage,
  siteResetVercelWaitTimedOut,
  SITE_RESET_VERCEL_WAIT_TIMEOUT_MS,
} from './site-reset-publish';
import { SiteResetExecutionError } from './site-reset-execution-error';
import { executeApprovedSiteReset } from './execute-site-reset';

const PREV_TOKEN = process.env.GITHUB_TOKEN;
const PREV_REPO = process.env.GITHUB_REPO;

describe('site reset publish', () => {
  it('publishSiteResetConfigToRepository rejects missing GitHub config with plain message', async () => {
    delete process.env.GITHUB_TOKEN;
    delete process.env.GITHUB_REPO;
    await assert.rejects(
      () => publishSiteResetConfigToRepository('{}'),
      (err: unknown) => {
        assert.ok(err instanceof SiteResetExecutionError);
        assert.equal(err.userMessage, siteResetGithubNotConfiguredUserMessage());
        assert.match(err.debugMessage ?? '', /GITHUB/i);
        return true;
      }
    );
  });

  it('executeApprovedSiteReset does not return skipped when config exists but GitHub is missing', async () => {
    process.env.NEXT_PUBLIC_MOCK_API = 'true';
    delete process.env.GITHUB_TOKEN;
    delete process.env.GITHUB_REPO;
    const { writeFile } = await import('fs/promises');
    const path = await import('path');
    await writeFile(
      path.join(process.cwd(), 'site-config.json'),
      JSON.stringify({ version: 1, configured: true, companyId: 'c1', companySlug: 's', name: 'N' }) +
        '\n',
      'utf8'
    );
    await assert.rejects(
      () =>
        executeApprovedSiteReset({
          accessToken: 'tok',
          companyId: 'c1',
          task: {
            id: 't1',
            status: 'done',
            metadata: { approved: true, remove_products: false },
          } as import('./site-reset-tasks').SiteResetTask,
        }),
      (err: unknown) => err instanceof SiteResetExecutionError
    );
  });

  it('siteResetVercelWaitTimedOut respects timeout window', () => {
    const now = 1_000_000;
    assert.equal(
      siteResetVercelWaitTimedOut({ updatedAt: now - SITE_RESET_VERCEL_WAIT_TIMEOUT_MS - 1 }, now),
      true
    );
    assert.equal(
      siteResetVercelWaitTimedOut({ updatedAt: now - 1000, waitingVercelSince: now - 1000 }, now),
      false
    );
  });
});

describe('site reset publish teardown', () => {
  it('restore env', () => {
    if (PREV_TOKEN === undefined) delete process.env.GITHUB_TOKEN;
    else process.env.GITHUB_TOKEN = PREV_TOKEN;
    if (PREV_REPO === undefined) delete process.env.GITHUB_REPO;
    else process.env.GITHUB_REPO = PREV_REPO;
  });
});