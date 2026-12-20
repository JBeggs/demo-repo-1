import { classifyImageProviderFailure } from './ai-image-errors';

const CURSOR_API_BASE = 'https://api.cursor.com/v1';

export type CursorAgentCreateResult = {
  agentId: string;
  runId?: string;
  agentUrl?: string;
  prUrl?: string;
  status?: string;
  modelUsed: string;
};

export function cursorApiConfigured(): boolean {
  return Boolean(process.env.CURSOR_API_KEY?.trim());
}

function authHeader(apiKey: string): string {
  return `Basic ${Buffer.from(`${apiKey}:`).toString('base64')}`;
}

function cursorApiKey(): string {
  const apiKey = process.env.CURSOR_API_KEY?.trim();
  if (!apiKey) throw new Error('CURSOR_API_KEY is not configured');
  return apiKey;
}

function cursorTimeoutMs(): number {
  const raw = process.env.CURSOR_API_TIMEOUT_MS;
  const n = raw ? Number(raw) : 120_000;
  if (!Number.isFinite(n)) return 120_000;
  return Math.max(30_000, Math.min(n, 600_000));
}

/** Keep agent-create calls within typical serverless ceilings (Vercel). */
function cursorAgentCreateTimeoutMs(): number {
  const raw = process.env.CURSOR_AGENT_CREATE_TIMEOUT_MS;
  const n = raw ? Number(raw) : 25_000;
  if (!Number.isFinite(n)) return 25_000;
  return Math.max(5_000, Math.min(n, 55_000));
}

/** Single Cursor agent model — composer-2.5 unless CURSOR_MODEL_ID is set. */
export function resolveCursorAgentModelId(): string {
  const id = (process.env.CURSOR_MODEL_ID || 'composer-2.5').trim();
  return id || 'composer-2.5';
}

/** @deprecated use resolveCursorAgentModelId */
export function defaultCursorAgentModelIds(): string[] {
  return [resolveCursorAgentModelId()];
}

export async function createCursorCloudAgent(params: {
  prompt: string;
  repoUrl: string;
  startingRef?: string;
  modelIds?: string[];
  autoCreatePR?: boolean;
}): Promise<CursorAgentCreateResult> {
  const apiKey = cursorApiKey();
  const modelId =
    params.modelIds?.[0]?.trim() || resolveCursorAgentModelId();

  const res = await fetch(`${CURSOR_API_BASE}/agents`, {
    method: 'POST',
    headers: {
      Authorization: authHeader(apiKey),
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      prompt: { text: params.prompt },
      model: { id: modelId },
      repos: [{ url: params.repoUrl, startingRef: params.startingRef || 'main' }],
      autoCreatePR: params.autoCreatePR ?? false,
      workOnCurrentBranch: false,
    }),
    signal: AbortSignal.timeout(cursorAgentCreateTimeoutMs()),
  });

  if (!res.ok) {
    const text = await res.text();
    const snippet = text.slice(0, 500) || `Cursor agent create failed (${res.status})`;
    if (res.status === 429 || res.status === 402 || res.status === 403) {
      throw classifyImageProviderFailure(res.status, text);
    }
    throw classifyImageProviderFailure(res.status >= 500 ? res.status : 502, snippet);
  }

  const data = (await res.json()) as {
    id?: string;
    latestRunId?: string;
    latest_run_id?: string;
    agent?: { id?: string; url?: string; status?: string; latestRunId?: string; latest_run_id?: string };
    run?: { id?: string };
    runs?: { id?: string }[];
    pullRequestUrl?: string;
    prUrl?: string;
  };
  const agentId = data.agent?.id || data.id || '';
  const runId =
    data.run?.id ||
    data.agent?.latestRunId ||
    data.agent?.latest_run_id ||
    data.latestRunId ||
    data.latest_run_id ||
    data.runs?.[0]?.id;
  return {
    agentId,
    runId,
    agentUrl: data.agent?.url || (agentId ? `https://cursor.com/agents/${agentId}` : undefined),
    prUrl: data.pullRequestUrl || data.prUrl,
    status: data.agent?.status || 'queued',
    modelUsed: modelId,
  };
}

export async function fetchCursorAgentStatus(agentId: string): Promise<{
  status?: string;
  prUrl?: string;
  latestRunId?: string;
}> {
  const record = await fetchCursorAgentRecord(agentId);
  return {
    status: record.status,
    prUrl: record.prUrl,
    latestRunId: record.latestRunId,
  };
}

/** GET /agents/:id — normalizes run id fields from Cursor API variants. */
export async function fetchCursorAgentRecord(agentId: string): Promise<{
  status?: string;
  prUrl?: string;
  latestRunId?: string;
}> {
  const apiKey = process.env.CURSOR_API_KEY?.trim();
  if (!apiKey) return {};
  const res = await fetch(`${CURSOR_API_BASE}/agents/${encodeURIComponent(agentId)}`, {
    headers: { Authorization: authHeader(apiKey) },
    signal: AbortSignal.timeout(cursorTimeoutMs()),
  });
  if (!res.ok) return {};
  const data = (await res.json()) as {
    agent?: {
      status?: string;
      latestRunId?: string;
      latest_run_id?: string;
    };
    run?: { id?: string };
    runs?: { id?: string }[];
    latestRunId?: string;
    latest_run_id?: string;
    pullRequestUrl?: string;
    prUrl?: string;
  };
  const agent = data.agent;
  const latestRunId =
    data.run?.id ||
    agent?.latestRunId ||
    agent?.latest_run_id ||
    data.latestRunId ||
    data.latest_run_id ||
    data.runs?.[0]?.id;
  return {
    status: agent?.status,
    prUrl: data.pullRequestUrl || data.prUrl,
    latestRunId,
  };
}

/** Single follow-up read when agent create omits run id in the POST body. */
export async function resolveCursorAgentRunId(
  agentId: string,
  hintRunId?: string
): Promise<string | undefined> {
  if (hintRunId?.trim()) return hintRunId.trim();
  if (!agentId.trim()) return undefined;
  const record = await fetchCursorAgentRecord(agentId);
  return record.latestRunId?.trim() || undefined;
}

export type CursorRunPayload = {
  id?: string;
  status?: string;
  result?: string;
  error?: string;
};

export async function fetchCursorRun(
  agentId: string,
  runId: string
): Promise<CursorRunPayload> {
  const apiKey = cursorApiKey();
  const res = await fetch(
    `${CURSOR_API_BASE}/agents/${encodeURIComponent(agentId)}/runs/${encodeURIComponent(runId)}`,
    {
      headers: { Authorization: authHeader(apiKey) },
      signal: AbortSignal.timeout(cursorTimeoutMs()),
    }
  );
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Cursor get_run failed (${res.status}): ${text.slice(0, 300)}`);
  }
  const data = await res.json();
  return normalizeCursorRunPayload(data);
}

function cursorRunErrorText(error: unknown): string | undefined {
  if (error == null) return undefined;
  if (typeof error === 'string') return error;
  if (typeof error === 'object' && 'message' in error) {
    return String((error as { message: unknown }).message);
  }
  try {
    return JSON.stringify(error).slice(0, 500);
  } catch {
    return undefined;
  }
}

/** Cursor API may return `{ run: { status } }` or a flat run object. */
export function normalizeCursorRunPayload(data: unknown): CursorRunPayload {
  const row = data as {
    run?: CursorRunPayload & { result?: string; error?: unknown };
    id?: string;
    status?: string;
    result?: string;
    error?: unknown;
  };
  const run = row.run ?? row;
  return {
    id: run.id,
    status: run.status,
    result: run.result,
    error: cursorRunErrorText(run.error ?? row.error),
  };
}

export function cursorRunStatusNormalized(status: string | undefined): string {
  return (status || '').trim().toUpperCase();
}

export function cursorRunStillRunning(status: string | undefined): boolean {
  const s = cursorRunStatusNormalized(status);
  if (!s) return true;
  return (
    s === 'CREATING' ||
    s === 'RUNNING' ||
    s === 'QUEUED' ||
    s === 'PENDING' ||
    s === 'IN_PROGRESS' ||
    s === 'WORKING' ||
    s === 'STARTED' ||
    s === 'STARTING'
  );
}

export function cursorRunFinishedOk(status: string | undefined): boolean {
  const s = cursorRunStatusNormalized(status);
  return (
    s === 'FINISHED' ||
    s === 'COMPLETED' ||
    s === 'SUCCEEDED' ||
    s === 'SUCCESS' ||
    s === 'COMPLETE' ||
    s === 'DONE'
  );
}

export function cursorRunFinishedFailed(status: string | undefined): boolean {
  const s = cursorRunStatusNormalized(status);
  return (
    s === 'FAILED' ||
    s === 'FAILURE' ||
    s === 'ERROR' ||
    s === 'CANCELLED' ||
    s === 'CANCELED' ||
    s === 'STOPPED'
  );
}

export async function listCursorArtifacts(agentId: string): Promise<{ path?: string }[]> {
  const apiKey = cursorApiKey();
  const res = await fetch(
    `${CURSOR_API_BASE}/agents/${encodeURIComponent(agentId)}/artifacts`,
    {
      headers: { Authorization: authHeader(apiKey) },
      signal: AbortSignal.timeout(cursorTimeoutMs()),
    }
  );
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Cursor list artifacts failed (${res.status}): ${text.slice(0, 300)}`);
  }
  const data = (await res.json()) as {
    items?: CursorArtifactListItem[];
    artifacts?: CursorArtifactListItem[];
  };
  return listCursorArtifactItems(data.items ?? data.artifacts);
}

type CursorArtifactListItem = { path?: string; name?: string; file?: string };

/** Exported for unit tests (artifact list shapes vary slightly). */
export function listCursorArtifactItems(
  items: CursorArtifactListItem[] | undefined
): { path?: string }[] {
  const out: { path?: string }[] = [];
  for (const item of items || []) {
    const path = (item.path || item.name || item.file || '').replace(/\\/g, '/').trim();
    if (path) out.push({ path });
  }
  return out;
}

export async function downloadCursorArtifactBytes(
  agentId: string,
  artifactPath: string
): Promise<Buffer> {
  const apiKey = cursorApiKey();
  const q = new URLSearchParams({ path: artifactPath });
  const res = await fetch(
    `${CURSOR_API_BASE}/agents/${encodeURIComponent(agentId)}/artifacts/download?${q}`,
    {
      headers: { Authorization: authHeader(apiKey) },
      signal: AbortSignal.timeout(cursorTimeoutMs()),
    }
  );
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Cursor artifact download failed (${res.status}): ${text.slice(0, 300)}`);
  }
  const payload = (await res.json()) as { url?: string };
  const url = payload.url;
  if (!url) throw new Error('Cursor artifact download response missing url');
  const final = await fetch(url, { signal: AbortSignal.timeout(cursorTimeoutMs()) });
  if (!final.ok) throw new Error(`Cursor artifact fetch failed (${final.status})`);
  return Buffer.from(await final.arrayBuffer());
}