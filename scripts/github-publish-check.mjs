import assert from 'node:assert/strict';

function isEmptyRepositoryError(status, body) {
  if (status !== 409) return false;
  const lower = body.toLowerCase();
  return lower.includes('git repository is empty') || lower.includes('repository is empty');
}

function listDirectChildren(dir, paths) {
  const files = [];
  const dirs = new Set();
  const prefix = dir ? `${dir}/` : '';
  for (const fullPath of paths) {
    if (dir && !fullPath.startsWith(prefix)) continue;
    const rest = dir ? fullPath.slice(prefix.length) : fullPath;
    if (!rest) continue;
    const slash = rest.indexOf('/');
    if (slash === -1) files.push(rest);
    else dirs.add(rest.slice(0, slash));
  }
  return { files, dirs: [...dirs] };
}

assert.equal(isEmptyRepositoryError(409, 'Git Repository is empty.'), true);
assert.equal(isEmptyRepositoryError(404, 'empty'), false);
const sample = listDirectChildren('', ['README.md', 'src/app/page.tsx', 'src/lib/a.ts']);
assert.deepEqual(sample.files, ['README.md']);
assert.deepEqual(sample.dirs, ['src']);
const nested = listDirectChildren('src', ['src/app/page.tsx', 'src/lib/a.ts']);
assert.deepEqual(nested.files, []);
assert.deepEqual(nested.dirs, ['app', 'lib']);

function slugifyRepoName(input, maxLen = 90) {
  let s = input
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .replace(/-+/g, '-');
  if (s.length > maxLen) s = s.slice(0, maxLen).replace(/-+$/, '');
  return s;
}

assert.equal(slugifyRepoName('Test Company 1!'), 'test-company-1');
assert.equal(slugifyRepoName(''), '');

function withSuffix(slug, suffix = '-website') {
  return `${slug}${suffix}`;
}
assert.equal(withSuffix('everloom'), 'everloom-website');
assert.equal(`${withSuffix('everloom')}-2`, 'everloom-website-2');

console.log('github-publish-check: ok');