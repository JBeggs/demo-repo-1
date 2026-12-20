import assert from 'node:assert/strict';
import { describe, it, afterEach } from 'node:test';
import { requireCursorEnv } from './cursor-build-launch';

function saveEnv(keys: string[]): Record<string, string | undefined> {
  const saved: Record<string, string | undefined> = {};
  for (const k of keys) saved[k] = process.env[k];
  return saved;
}
function restoreEnv(saved: Record<string, string | undefined>): void {
  for (const [k, v] of Object.entries(saved)) {
    if (v === undefined) delete process.env[k];
    else process.env[k] = v;
  }
}

const ENV_KEYS = ['CURSOR_API_KEY', 'CURSOR_BRAND_REPO_URL', 'CURSOR_RESEARCH_REPO_URL', 'GITHUB_REPO'];

describe('requireCursorEnv', () => {
  let saved: Record<string, string | undefined>;
  afterEach(() => restoreEnv(saved));

  it('throws naming CURSOR_API_KEY when it is absent', () => {
    saved = saveEnv(ENV_KEYS);
    delete process.env.CURSOR_API_KEY;
    delete process.env.CURSOR_BRAND_REPO_URL;
    delete process.env.CURSOR_RESEARCH_REPO_URL;
    delete process.env.GITHUB_REPO;
    assert.throws(() => requireCursorEnv(), (err: Error) => {
      assert.match(err.message, /CURSOR_API_KEY/);
      return true;
    });
  });

  it('throws naming CURSOR_BRAND_REPO_URL when API key is present but repo is absent', () => {
    saved = saveEnv(ENV_KEYS);
    process.env.CURSOR_API_KEY = 'sk-test';
    delete process.env.CURSOR_BRAND_REPO_URL;
    delete process.env.CURSOR_RESEARCH_REPO_URL;
    delete process.env.GITHUB_REPO;
    assert.throws(() => requireCursorEnv(), (err: Error) => {
      assert.match(err.message, /CURSOR_BRAND_REPO_URL/);
      return true;
    });
  });

  it('resolves CURSOR_BRAND_REPO_URL when both are set', () => {
    saved = saveEnv(ENV_KEYS);
    process.env.CURSOR_API_KEY = 'sk-test';
    process.env.CURSOR_BRAND_REPO_URL = 'https://github.com/owner/repo';
    delete process.env.CURSOR_RESEARCH_REPO_URL;
    delete process.env.GITHUB_REPO;
    const result = requireCursorEnv();
    assert.equal(result.apiKey, 'sk-test');
    assert.equal(result.repoUrl, 'https://github.com/owner/repo');
  });

  it('falls back to CURSOR_RESEARCH_REPO_URL', () => {
    saved = saveEnv(ENV_KEYS);
    process.env.CURSOR_API_KEY = 'sk-test';
    delete process.env.CURSOR_BRAND_REPO_URL;
    process.env.CURSOR_RESEARCH_REPO_URL = 'https://github.com/owner/research';
    delete process.env.GITHUB_REPO;
    const result = requireCursorEnv();
    assert.equal(result.repoUrl, 'https://github.com/owner/research');
  });

  it('falls back to GITHUB_REPO slug when no explicit repo URL is set', () => {
    saved = saveEnv(ENV_KEYS);
    process.env.CURSOR_API_KEY = 'sk-test';
    delete process.env.CURSOR_BRAND_REPO_URL;
    delete process.env.CURSOR_RESEARCH_REPO_URL;
    process.env.GITHUB_REPO = 'owner/my-repo';
    const result = requireCursorEnv();
    assert.equal(result.repoUrl, 'https://github.com/owner/my-repo');
  });

  it('throws naming CURSOR_BRAND_REPO_URL when GITHUB_REPO slug is invalid', () => {
    saved = saveEnv(ENV_KEYS);
    process.env.CURSOR_API_KEY = 'sk-test';
    delete process.env.CURSOR_BRAND_REPO_URL;
    delete process.env.CURSOR_RESEARCH_REPO_URL;
    process.env.GITHUB_REPO = 'not-a-valid/slug!';
    assert.throws(() => requireCursorEnv(), (err: Error) => {
      assert.match(err.message, /CURSOR_BRAND_REPO_URL/);
      return true;
    });
  });
});
