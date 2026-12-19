const GITHUB_API = 'https://api.github.com';

export type CommitFile = {
  path: string;
  content: string;
  /** Defaults to utf-8 text; use base64 for binary images. */
  encoding?: 'utf-8' | 'base64';
};

export function parseGithubRepoEnv(): { owner: string; repo: string } {
  const slug = (process.env.GITHUB_REPO || 'JBeggs/site-builder-new').trim();
  if (slug.includes('://') || /^github\.com\//i.test(slug)) {
    throw new Error('GITHUB_REPO must be owner/repo');
  }
  const slash = slug.indexOf('/');
  if (slash <= 0 || slash >= slug.length - 1) {
    throw new Error('GITHUB_REPO must be owner/repo');
  }
  const owner = slug.slice(0, slash);
  const repo = slug.slice(slash + 1);
  if (!owner || !repo) {
    throw new Error('GITHUB_REPO must be owner/repo');
  }
  return { owner, repo };
}

function headers(): Record<string, string> {
  const token = process.env.GITHUB_TOKEN;
  if (!token) throw new Error('GITHUB_TOKEN is not configured');
  return {
    Authorization: `Bearer ${token}`,
    Accept: 'application/vnd.github+json',
    'X-GitHub-Api-Version': '2022-11-28',
    'Content-Type': 'application/json',
  };
}

async function gh<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${GITHUB_API}${path}`, {
    ...init,
    headers: { ...headers(), ...(init?.headers as Record<string, string>) },
  });
  if (!res.ok) {
    throw new Error(`GitHub ${path}: ${res.status} ${await res.text()}`);
  }
  if (res.status === 204) return undefined as T;
  return res.json() as Promise<T>;
}

export function isGithubRepoConfigured(): boolean {
  return Boolean(process.env.GITHUB_TOKEN && process.env.GITHUB_REPO);
}

export async function getDefaultBranchSha(): Promise<{ branch: string; sha: string }> {
  const { owner, repo } = parseGithubRepoEnv();
  const meta = await gh<{ default_branch: string }>(`/repos/${owner}/${repo}`);
  const branch = meta.default_branch || 'main';
  const ref = await gh<{ object: { sha: string } }>(
    `/repos/${owner}/${repo}/git/ref/heads/${branch}`
  );
  return { branch, sha: ref.object.sha };
}

async function createBranch(branchName: string, fromSha: string): Promise<void> {
  const { owner, repo } = parseGithubRepoEnv();
  await gh(`/repos/${owner}/${repo}/git/refs`, {
    method: 'POST',
    body: JSON.stringify({ ref: `refs/heads/${branchName}`, sha: fromSha }),
  });
}

async function createBlob(content: string, encoding: 'utf-8' | 'base64' = 'utf-8'): Promise<string> {
  const { owner, repo } = parseGithubRepoEnv();
  const payload =
    encoding === 'base64'
      ? { content, encoding: 'base64' }
      : { content: Buffer.from(content, 'utf8').toString('base64'), encoding: 'base64' };
  const result = await gh<{ sha: string }>(`/repos/${owner}/${repo}/git/blobs`, {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  return result.sha;
}

async function commitFilesOnBranch(
  branch: string,
  parentSha: string,
  files: CommitFile[],
  message: string
): Promise<string> {
  const { owner, repo } = parseGithubRepoEnv();
  const treeEntries: { path: string; mode: string; type: 'blob'; sha: string }[] = [];
  for (const file of files) {
    const blobSha = await createBlob(file.content, file.encoding || 'utf-8');
    treeEntries.push({ path: file.path, mode: '100644', type: 'blob', sha: blobSha });
  }
  const parentCommit = await gh<{ tree: { sha: string } }>(
    `/repos/${owner}/${repo}/git/commits/${parentSha}`
  );
  const tree = await gh<{ sha: string }>(`/repos/${owner}/${repo}/git/trees`, {
    method: 'POST',
    body: JSON.stringify({ tree: treeEntries, base_tree: parentCommit.tree.sha }),
  });
  const commit = await gh<{ sha: string }>(`/repos/${owner}/${repo}/git/commits`, {
    method: 'POST',
    body: JSON.stringify({
      message,
      tree: tree.sha,
      parents: [parentSha],
    }),
  });
  await gh(`/repos/${owner}/${repo}/git/refs/heads/${branch}`, {
    method: 'PATCH',
    body: JSON.stringify({ sha: commit.sha, force: true }),
  });
  return commit.sha;
}

async function mergeBranchIntoMain(branch: string, mainBranch: string): Promise<string> {
  const { owner, repo } = parseGithubRepoEnv();
  try {
    const merged = await gh<{ sha: string }>(`/repos/${owner}/${repo}/merges`, {
      method: 'POST',
      body: JSON.stringify({
        base: mainBranch,
        head: branch,
        commit_message: `chore: merge ${branch} site update`,
      }),
    });
    return merged.sha;
  } catch (err) {
    const message = err instanceof Error ? err.message : '';
    if (message.includes('204') || message.includes('already up')) {
      const ref = await gh<{ object: { sha: string } }>(
        `/repos/${owner}/${repo}/git/ref/heads/${mainBranch}`
      );
      return ref.object.sha;
    }
    throw err;
  }
}

export async function publishFilesToMainRepo(params: {
  files: CommitFile[];
  message: string;
}): Promise<{ branch: string; commitSha: string; mergedSha: string }> {
  const { branch: mainBranch, sha: mainSha } = await getDefaultBranchSha();
  const workBranch = `cursor/site-update-${Date.now()}`;
  await createBranch(workBranch, mainSha);
  const commitSha = await commitFilesOnBranch(
    workBranch,
    mainSha,
    params.files,
    params.message
  );
  const mergedSha = await mergeBranchIntoMain(workBranch, mainBranch);
  return { branch: mainBranch, commitSha, mergedSha };
}

export async function mockPublishFiles(): Promise<{
  branch: string;
  commitSha: string;
  mergedSha: string;
}> {
  await new Promise((r) => setTimeout(r, 600));
  return {
    branch: 'main',
    commitSha: `mock-${Date.now()}`,
    mergedSha: `mock-merged-${Date.now()}`,
  };
}