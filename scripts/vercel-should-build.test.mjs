import assert from 'node:assert/strict';
import { execSync } from 'node:child_process';
import { mkdtempSync, writeFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';

function runInRepo(files, commits) {
  const dir = mkdtempSync(join(tmpdir(), 'vercel-should-build-'));
  execSync('git init -b main', { cwd: dir, stdio: 'pipe' });
  execSync('git config user.email "t@t.com" && git config user.name "T"', {
    cwd: dir,
    stdio: 'pipe',
    shell: true,
  });
  for (const [path, content] of Object.entries(files)) {
    const full = join(dir, path);
    mkdirSync(join(full, '..'), { recursive: true });
    writeFileSync(full, content);
  }
  if (Object.keys(files).length) {
    execSync('git add -A && git commit -m "init"', { cwd: dir, stdio: 'pipe', shell: true });
  }
  for (const { paths, message } of commits) {
    for (const [path, content] of Object.entries(paths)) {
      const full = join(dir, path);
      mkdirSync(join(full, '..'), { recursive: true });
      writeFileSync(full, content);
    }
    execSync(`git add -A && git commit -m ${JSON.stringify(message)}`, {
      cwd: dir,
      stdio: 'pipe',
      shell: true,
    });
  }
  const script = join(process.cwd(), 'scripts/vercel-should-build.sh');
  try {
    execSync(`bash ${JSON.stringify(script)}`, { cwd: dir, stdio: 'pipe' });
    return 0;
  } catch (err) {
    return err.status ?? 1;
  }
}

assert.equal(
  runInRepo({ 'README.md': 'hi\n' }, [{ paths: { 'onboarding-drafts/a.json': '{}' }, message: 'chore: save onboarding draft progress' }]),
  0,
  'skip when only onboarding-drafts paths change'
);

assert.equal(
  runInRepo({ 'README.md': 'hi\n' }, [{ paths: { 'src/app.ts': 'x\n' }, message: 'chore: save onboarding draft progress' }]),
  1,
  'build when draft message but code file changed'
);

assert.equal(
  runInRepo({ 'README.md': 'hi\n' }, [{ paths: { 'src/app.ts': 'y\n' }, message: 'feat: real change' }]),
  1,
  'build normal commits'
);

console.log('vercel-should-build tests OK');