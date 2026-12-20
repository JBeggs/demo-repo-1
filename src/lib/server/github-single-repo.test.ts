import assert from 'node:assert/strict';
import { describe, it, afterEach } from 'node:test';
import { parseGithubRepoEnv } from './github-single-repo';

describe('parseGithubRepoEnv', () => {
  const prev = process.env.GITHUB_REPO;

  afterEach(() => {
    if (prev === undefined) delete process.env.GITHUB_REPO;
    else process.env.GITHUB_REPO = prev;
  });

  it('accepts owner/repo with surrounding whitespace', () => {
    process.env.GITHUB_REPO = '  JBeggs/site-builder-testing  ';
    assert.deepEqual(parseGithubRepoEnv(), {
      owner: 'JBeggs',
      repo: 'site-builder-testing',
    });
  });

  it('rejects values that are not exactly owner/repo', () => {
    process.env.GITHUB_REPO = 'site-builder-testing';
    assert.throws(() => parseGithubRepoEnv(), /GITHUB_REPO must be owner\/repo/);
    process.env.GITHUB_REPO = 'https://github.com/JBeggs/site-builder-testing';
    assert.throws(() => parseGithubRepoEnv(), /GITHUB_REPO must be owner\/repo/);
  });
});