import os from 'os';
import path from 'path';

/** Fixed Vercel tmp subfolder (override via env only at runtime in serverWritableRoot). */
const VERCEL_TMP_SUBDIR = 'site-builder-writable';

/** Writable root on Vercel: always under the process temp dir (read-only deploy except /tmp). */
const VERCEL_WRITABLE_ROOT = path.join(
  /* turbopackIgnore: true */ os.tmpdir(),
  VERCEL_TMP_SUBDIR
);

/**
 * Root directory for server-side file writes (usage JSON, draft cache, brand images, logs).
 * On Vercel the deployment filesystem is read-only except `/tmp`.
 */
export function serverWritableRoot(): string {
  const override =
    process.env.SERVER_WRITABLE_ROOT?.trim() || process.env.SB_WRITABLE_ROOT?.trim();
  if (override) return override;
  const vercelSubdir = process.env.VERCEL_WRITABLE_SUBDIR?.trim();
  if (process.env.VERCEL) {
    return vercelSubdir
      ? path.join(/* turbopackIgnore: true */ os.tmpdir(), vercelSubdir)
      : VERCEL_WRITABLE_ROOT;
  }
  return path.join(/* turbopackIgnore: true */ process.cwd());
}

/** Join under {@link serverWritableRoot} — segments must be static literals at call sites. */
export function serverWritablePath(...segments: string[]): string {
  return path.join(/* turbopackIgnore: true */ serverWritableRoot(), ...segments);
}

export function serverRunsOnVercel(): boolean {
  return Boolean(process.env.VERCEL);
}

/** For tests: writable stores must not resolve under cwd on Vercel. */
export function serverWritablePathMustNotUseCwd(resolved: string): boolean {
  if (!serverRunsOnVercel()) return true;
  const cwd = path.resolve(/* turbopackIgnore: true */ process.cwd());
  const abs = path.resolve(resolved);
  return abs !== cwd && !abs.startsWith(`${cwd}${path.sep}`);
}