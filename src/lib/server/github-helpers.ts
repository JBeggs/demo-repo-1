/** Shared GitHub publish helpers (testable without API). */

export function isEmptyRepositoryError(status: number, body: string): boolean {
  if (status !== 409) return false;
  const lower = body.toLowerCase();
  return lower.includes('git repository is empty') || lower.includes('repository is empty');
}

export function parseGithubErrorStatus(message: string): number | null {
  const match = message.match(/GitHub API [^:]+: (\d{3})/);
  return match ? Number(match[1]) : null;
}

export type DirChildren = { files: string[]; dirs: string[] };

export function listDirectChildren(dir: string, paths: string[]): DirChildren {
  const files: string[] = [];
  const dirs = new Set<string>();
  const prefix = dir ? `${dir}/` : '';

  for (const fullPath of paths) {
    if (dir && !fullPath.startsWith(prefix)) continue;
    const rest = dir ? fullPath.slice(prefix.length) : fullPath;
    if (!rest) continue;
    const slash = rest.indexOf('/');
    if (slash === -1) {
      files.push(rest);
    } else {
      dirs.add(rest.slice(0, slash));
    }
  }

  return { files, dirs: [...dirs].sort() };
}

export async function sleep(ms: number): Promise<void> {
  await new Promise((resolve) => setTimeout(resolve, ms));
}

/** Backoff schedule ~60s total (18 attempts). */
export function backoffMs(attempt: number): number {
  const schedule = [1000, 1500, 2000, 2000, 2500, 3000, 3000, 3500, 4000, 4000];
  return schedule[Math.min(attempt, schedule.length - 1)];
}