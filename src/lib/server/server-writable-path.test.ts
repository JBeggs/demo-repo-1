import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  serverWritablePathMustNotUseCwd,
  serverWritableRoot,
} from './server-writable-path';
import { listServerMutableStoreRoots } from './server-writable-stores';

describe('server writable paths on Vercel', () => {
  it('mutable store roots must not resolve under process.cwd()', () => {
    const prev = process.env.VERCEL;
    process.env.VERCEL = '1';
  delete process.env.SERVER_WRITABLE_ROOT;
    delete process.env.SB_WRITABLE_ROOT;
    try {
      const root = serverWritableRoot();
      assert.ok(serverWritablePathMustNotUseCwd(root), `root should not be cwd: ${root}`);
      for (const store of listServerMutableStoreRoots()) {
        assert.ok(
          serverWritablePathMustNotUseCwd(store.path),
          `${store.name} must not use cwd on Vercel: ${store.path}`
        );
      }
    } finally {
      if (prev === undefined) delete process.env.VERCEL;
      else process.env.VERCEL = prev;
    }
  });
});