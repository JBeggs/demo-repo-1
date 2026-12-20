import {
  backoffMs,
  isEmptyRepositoryError,
  listDirectChildren,
  sleep,
} from './github-helpers';

const GITHUB_API = 'https://api.github.com';

export class GithubTemplateNotConfiguredError extends Error {
  constructor(public readonly templateFullName: string) {
    super(
      `GitHub repo ${templateFullName} is not marked as a template. Open the repo on GitHub → ` +
        `Settings → check "Template repository", then retry publish.`
    );
    this.name = 'GithubTemplateNotConfiguredError';
  }
}

export type GithubProgress = (detail: string) => void;

function githubHeaders(): Record<string, string> {
  const token = process.env.GITHUB_TOKEN;
  if (!token) {
    throw new Error('GITHUB_TOKEN is not configured');
  }
  return {
    Authorization: `Bearer ${token}`,
    Accept: 'application/vnd.github+json',
    'X-GitHub-Api-Version': '2022-11-28',
    'Content-Type': 'application/json',
  };
}

export function isGithubConfigured(): boolean {
  return Boolean(process.env.GITHUB_TOKEN && process.env.GITHUB_OWNER);
}

export function fullRepoSlug(owner: string, repoName: string): string {
  return `${owner}/${repoName}`;
}

function templateCoords(): { templateOwner: string; templateRepo: string; templateFull: string } {
  const template = process.env.GITHUB_TEMPLATE_REPO || 'JBeggs/Website-builder';
  const [templateOwner, templateRepo] = template.split('/');
  return { templateOwner, templateRepo, templateFull: `${templateOwner}/${templateRepo}` };
}

async function githubRaw(path: string, init?: RequestInit): Promise<Response> {
  return fetch(`${GITHUB_API}${path}`, {
    ...init,
    headers: { ...githubHeaders(), ...(init?.headers as Record<string, string>) },
  });
}

async function githubJson<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await githubRaw(path, init);
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`GitHub API ${path}: ${res.status} ${text}`);
  }
  if (res.status === 204) return undefined as T;
  return res.json() as Promise<T>;
}

export async function renameRepository(
  owner: string,
  currentName: string,
  newName: string
): Promise<void> {
  await githubJson(`/repos/${owner}/${currentName}`, {
    method: 'PATCH',
    body: JSON.stringify({ name: newName }),
  });
}

export async function repoExists(owner: string, repoName: string): Promise<boolean> {
  const res = await githubRaw(`/repos/${owner}/${repoName}`);
  return res.ok;
}

export async function assertTemplateRepository(): Promise<void> {
  const { templateOwner, templateRepo, templateFull } = templateCoords();
  const meta = await githubJson<{ is_template?: boolean }>(
    `/repos/${templateOwner}/${templateRepo}`
  );
  if (!meta.is_template) {
    throw new GithubTemplateNotConfiguredError(templateFull);
  }
}

type RepoMeta = { default_branch: string; size: number };

export async function getRepoMeta(owner: string, repoName: string): Promise<RepoMeta> {
  return githubJson(`/repos/${owner}/${repoName}`);
}

type RefResult = { sha: string; branch: string; empty: boolean };

export async function getDefaultBranchRef(
  owner: string,
  repoName: string
): Promise<RefResult> {
  const meta = await getRepoMeta(owner, repoName);
  const branch = meta.default_branch || 'main';
  const res = await githubRaw(`/repos/${owner}/${repoName}/git/ref/heads/${branch}`);
  if (res.ok) {
    const ref = (await res.json()) as { object: { sha: string } };
    return { sha: ref.object.sha, branch, empty: false };
  }
  const text = await res.text();
  if (isEmptyRepositoryError(res.status, text) || res.status === 404) {
    return { sha: '', branch, empty: true };
  }
  throw new Error(`GitHub API ref/heads/${branch}: ${res.status} ${text}`);
}

export async function waitForDefaultBranchRef(
  owner: string,
  repoName: string,
  onProgress?: GithubProgress
): Promise<{ sha: string; branch: string; seeded: boolean }> {
  for (let attempt = 0; attempt < 18; attempt += 1) {
    const ref = await getDefaultBranchRef(owner, repoName);
    if (!ref.empty && ref.sha) {
      return { sha: ref.sha, branch: ref.branch, seeded: false };
    }
    onProgress?.(`Waiting for template copy (${attempt + 1}/18)…`);
    await sleep(backoffMs(attempt));
  }
  const seeded = await seedEmptyRepoFromTemplate(owner, repoName, onProgress);
  return { sha: seeded.sha, branch: seeded.branch, seeded: true };
}

type TreeEntry = { path?: string; mode?: string; type: string; sha: string };

async function fetchTemplateCommit(): Promise<{ commitSha: string; branch: string }> {
  const { templateOwner, templateRepo } = templateCoords();
  const meta = await getRepoMeta(templateOwner, templateRepo);
  const branch = meta.default_branch || 'main';
  const ref = await githubJson<{ object: { sha: string } }>(
    `/repos/${templateOwner}/${templateRepo}/git/ref/heads/${branch}`
  );
  return { commitSha: ref.object.sha, branch };
}

async function fetchBlobBytes(owner: string, repo: string, sha: string): Promise<Uint8Array> {
  const res = await githubRaw(`/repos/${owner}/${repo}/git/blobs/${sha}`, {
    headers: { ...githubHeaders(), Accept: 'application/vnd.github.raw' },
  });
  if (!res.ok) {
    throw new Error(`GitHub blob ${sha}: ${res.status}`);
  }
  return new Uint8Array(await res.arrayBuffer());
}

async function createBlob(
  owner: string,
  repoName: string,
  bytes: Uint8Array
): Promise<string> {
  const content = Buffer.from(bytes).toString('base64');
  const result = await githubJson<{ sha: string }>(`/repos/${owner}/${repoName}/git/blobs`, {
    method: 'POST',
    body: JSON.stringify({ content, encoding: 'base64' }),
  });
  return result.sha;
}

async function createTree(
  owner: string,
  repoName: string,
  tree: { path: string; mode: string; sha: string; type: 'blob' | 'tree' }[]
): Promise<string> {
  const result = await githubJson<{ sha: string }>(`/repos/${owner}/${repoName}/git/trees`, {
    method: 'POST',
    body: JSON.stringify({ tree }),
  });
  return result.sha;
}

async function buildTreeForDir(
  owner: string,
  repoName: string,
  dir: string,
  blobPaths: Map<string, { sha: string; mode: string }>
): Promise<string> {
  const { files, dirs } = listDirectChildren(dir, [...blobPaths.keys()]);
  const items: { path: string; mode: string; sha: string; type: 'blob' | 'tree' }[] = [];

  for (const fileName of files) {
    const full = dir ? `${dir}/${fileName}` : fileName;
    const blob = blobPaths.get(full);
    if (!blob) continue;
    items.push({
      path: fileName,
      mode: blob.mode,
      sha: blob.sha,
      type: 'blob',
    });
  }

  for (const childDir of dirs) {
    const childFull = dir ? `${dir}/${childDir}` : childDir;
    const childTreeSha = await buildTreeForDir(owner, repoName, childFull, blobPaths);
    items.push({ path: childDir, mode: '040000', sha: childTreeSha, type: 'tree' });
  }

  return createTree(owner, repoName, items);
}

export async function seedEmptyRepoFromTemplate(
  owner: string,
  repoName: string,
  onProgress?: GithubProgress
): Promise<{ sha: string; branch: string }> {
  onProgress?.('Seeding empty repository from template…');
  const { templateOwner, templateRepo } = templateCoords();
  const { commitSha: templateCommit, branch } = await fetchTemplateCommit();

  const recursive = await githubJson<{ tree: TreeEntry[] }>(
    `/repos/${templateOwner}/${templateRepo}/git/trees/${templateCommit}?recursive=1`
  );
  const blobs = recursive.tree.filter((e) => e.type === 'blob' && e.path);

  const blobPaths = new Map<string, { sha: string; mode: string }>();
  let copied = 0;
  for (const entry of blobs) {
    const path = entry.path!;
    onProgress?.(`Copying template files (${copied + 1}/${blobs.length})…`);
    const bytes = await fetchBlobBytes(templateOwner, templateRepo, entry.sha);
    const newSha = await createBlob(owner, repoName, bytes);
    blobPaths.set(path, { sha: newSha, mode: entry.mode || '100644' });
    copied += 1;
  }

  const rootTreeSha = await buildTreeForDir(owner, repoName, '', blobPaths);
  const commit = await githubJson<{ sha: string }>(`/repos/${owner}/${repoName}/git/commits`, {
    method: 'POST',
    body: JSON.stringify({
      message: 'chore: seed storefront from Website-builder template',
      tree: rootTreeSha,
      parents: [],
    }),
  });

  const refPath = `refs/heads/${branch}`;
  const refRes = await githubRaw(`/repos/${owner}/${repoName}/git/refs/heads/${branch}`);
  if (refRes.ok) {
    await githubJson(`/repos/${owner}/${repoName}/git/refs/heads/${branch}`, {
      method: 'PATCH',
      body: JSON.stringify({ sha: commit.sha, force: true }),
    });
  } else {
    await githubJson(`/repos/${owner}/${repoName}/git/refs`, {
      method: 'POST',
      body: JSON.stringify({ ref: refPath, sha: commit.sha }),
    });
  }

  return { sha: commit.sha, branch };
}

export async function createRepoFromTemplate(
  owner: string,
  repoName: string,
  onProgress?: GithubProgress
): Promise<string> {
  await assertTemplateRepository();
  const { templateOwner, templateRepo } = templateCoords();
  const res = await githubRaw(`/repos/${templateOwner}/${templateRepo}/generate`, {
    method: 'POST',
    body: JSON.stringify({
      owner,
      name: repoName,
      private: true,
      description: `Published storefront for ${repoName}`,
    }),
  });

  if (res.status === 422) {
    const text = await res.text();
    if (text.toLowerCase().includes('already exists')) {
      onProgress?.('Repository already exists — verifying contents…');
      return fullRepoSlug(owner, repoName);
    }
    throw new Error(`GitHub API generate: ${res.status} ${text}`);
  }
  if (!res.ok) {
    throw new Error(`GitHub API generate: ${res.status} ${await res.text()}`);
  }

  onProgress?.('Template repository created — waiting for GitHub to finish copying…');
  return fullRepoSlug(owner, repoName);
}

type ContentFile = { sha?: string; content?: string; encoding?: string };

export async function getFile(
  owner: string,
  repoName: string,
  path: string,
  ref?: string
): Promise<ContentFile | null> {
  const query = ref ? `?ref=${encodeURIComponent(ref)}` : '';
  const res = await githubRaw(`/repos/${owner}/${repoName}/contents/${path}${query}`);
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(await res.text());
  return res.json() as Promise<ContentFile>;
}

export async function upsertFile(
  owner: string,
  repoName: string,
  path: string,
  contentUtf8: string,
  message: string,
  branch: string
): Promise<string> {
  const existing = await getFile(owner, repoName, path, branch);
  const content = Buffer.from(contentUtf8, 'utf8').toString('base64');
  const body: Record<string, string> = { message, content, branch };
  if (existing?.sha) body.sha = existing.sha;

  const result = await githubJson<{ commit: { sha: string } }>(
    `/repos/${owner}/${repoName}/contents/${path}`,
    { method: 'PUT', body: JSON.stringify(body) }
  );
  return result.commit.sha;
}

async function resolveDefaultBranchWithContent(
  owner: string,
  repoName: string,
  onProgress?: GithubProgress
): Promise<{ branch: string; seeded: boolean }> {
  const initial = await getDefaultBranchRef(owner, repoName);
  if (!initial.empty && initial.sha) {
    return { branch: initial.branch, seeded: false };
  }

  onProgress?.('Copying template…');
  const waited = await waitForDefaultBranchRef(owner, repoName, onProgress);
  return { branch: waited.branch, seeded: waited.seeded };
}

export async function publishConfigToRepo(params: {
  owner: string;
  repoName: string;
  configJson: string;
  onProgress?: GithubProgress;
}): Promise<{
  branch: string;
  commitSha: string;
  repoFullName: string;
  defaultBranch: string;
  seeded: boolean;
}> {
  const { owner, repoName, configJson, onProgress } = params;
  const repoFullName = fullRepoSlug(owner, repoName);

  await assertTemplateRepository();

  const exists = await repoExists(owner, repoName);
  if (!exists) {
    await createRepoFromTemplate(owner, repoName, onProgress);
  }

  const { branch: defaultBranch, seeded } = await resolveDefaultBranchWithContent(
    owner,
    repoName,
    onProgress
  );

  const commitSha = await upsertFile(
    owner,
    repoName,
    'site-config.json',
    configJson,
    `chore: publish storefront config`,
    defaultBranch
  );

  return {
    branch: defaultBranch,
    commitSha,
    repoFullName,
    defaultBranch,
    seeded,
  };
}

/** Simulated pipeline when tokens are absent (local screenshots / CI). */
export async function mockPublishConfig(): Promise<{
  branch: string;
  commitSha: string;
  repoFullName: string;
  defaultBranch: string;
}> {
  await sleep(400);
  return {
    branch: 'main',
    commitSha: 'mock-commit-sha',
    repoFullName: 'JBeggs/everloom-demo',
    defaultBranch: 'main',
  };
}