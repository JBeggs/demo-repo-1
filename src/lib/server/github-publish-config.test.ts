import assert from 'node:assert/strict';
import { describe, it, afterEach } from 'node:test';
import { isGithubRepoConfigured } from './github-single-repo';

describe('isGithubRepoConfigured', () => {
  const prevToken = process.env.GITHUB_TOKEN;
  const prevRepo = process.env.GITHUB_REPO;

  afterEach(() => {
    if (prevToken === undefined) delete process.env.GITHUB_TOKEN;
    else process.env.GITHUB_TOKEN = prevToken;
    if (prevRepo === undefined) delete process.env.GITHUB_REPO;
    else process.env.GITHUB_REPO = prevRepo;
  });

  it('is false when token or repo missing', () => {
    delete process.env.GITHUB_TOKEN;
    process.env.GITHUB_REPO = 'owner/repo';
    assert.equal(isGithubRepoConfigured(), false);
    process.env.GITHUB_TOKEN = 'ghp_test';
    delete process.env.GITHUB_REPO;
    assert.equal(isGithubRepoConfigured(), false);
  });

  it('is true when both are set', () => {
    process.env.GITHUB_TOKEN = 'ghp_test';
    process.env.GITHUB_REPO = 'owner/repo';
    assert.equal(isGithubRepoConfigured(), true);
  });
});