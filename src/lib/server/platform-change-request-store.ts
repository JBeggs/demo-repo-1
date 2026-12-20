import { mkdir, readFile, writeFile } from 'fs/promises';
import path from 'path';
import { serverWritablePath } from './server-writable-path';
import { randomUUID } from 'crypto';

export type PlatformChangeRequest = {
  id: string;
  createdAt: string;
  prompt: string;
  repo: 'site-builder-new' | 'site-builder-testing';
  repoUrl: string;
  status: string;
  agentId?: string;
  agentUrl?: string;
  prUrl?: string;
  modelUsed?: string;
  error?: string;
};

export function resolvePlatformChangeRequestDataDir(): string {
  return serverWritablePath('data');
}

const FILE = path.join(resolvePlatformChangeRequestDataDir(), 'platform-change-requests.json');

const REPOS = {
  'site-builder-new': 'https://github.com/JBeggs/site-builder-new',
  'site-builder-testing': 'https://github.com/JBeggs/site-builder-testing',
} as const;

export function repoUrlForTarget(repo: PlatformChangeRequest['repo']): string {
  return REPOS[repo];
}

async function readAll(): Promise<PlatformChangeRequest[]> {
  try {
    const raw = await readFile(FILE, 'utf8');
    return JSON.parse(raw) as PlatformChangeRequest[];
  } catch {
    return [];
  }
}

async function writeAll(rows: PlatformChangeRequest[]): Promise<void> {
  await mkdir(resolvePlatformChangeRequestDataDir(), { recursive: true });
  await writeFile(FILE, JSON.stringify(rows, null, 2) + '\n', 'utf8');
}

export async function listPlatformChangeRequests(): Promise<PlatformChangeRequest[]> {
  const rows = await readAll();
  return rows.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export async function getPlatformChangeRequest(id: string): Promise<PlatformChangeRequest | null> {
  const rows = await readAll();
  return rows.find((r) => r.id === id) || null;
}

export async function createPlatformChangeRequest(input: {
  prompt: string;
  repo: PlatformChangeRequest['repo'];
}): Promise<PlatformChangeRequest> {
  const row: PlatformChangeRequest = {
    id: randomUUID(),
    createdAt: new Date().toISOString(),
    prompt: input.prompt,
    repo: input.repo,
    repoUrl: repoUrlForTarget(input.repo),
    status: 'pending',
  };
  const rows = await readAll();
  rows.push(row);
  await writeAll(rows);
  return row;
}

export async function updatePlatformChangeRequest(
  id: string,
  patch: Partial<PlatformChangeRequest>
): Promise<PlatformChangeRequest | null> {
  const rows = await readAll();
  const idx = rows.findIndex((r) => r.id === id);
  if (idx < 0) return null;
  rows[idx] = { ...rows[idx], ...patch };
  await writeAll(rows);
  return rows[idx];
}