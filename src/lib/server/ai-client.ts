import { fetchFailureMessage } from './fetch-error-message';

export const DEFAULT_AI_BASE_URL = 'https://generativelanguage.googleapis.com/v1beta/openai/';
export const AI_CHAT_COMPLETIONS_PATH = '/chat/completions';

/** Join provider base URL and path without a double slash (strips trailing slashes on base). */
export function joinAiProviderUrl(baseUrl: string, path: string): string {
  const base = baseUrl.replace(/\/+$/, '');
  const segment = path.replace(/^\/+/, '');
  return segment ? `${base}/${segment}` : base;
}

export function aiProviderHttpError(status: number, bodyText: string): string {
  const message = `AI provider returned ${status} for ${AI_CHAT_COMPLETIONS_PATH}.`;
  const trimmed = bodyText.trim();
  if (!trimmed) return message;
  const detail = trimmed.length <= 200 ? trimmed : `${trimmed.slice(0, 200)}…`;
  return `${message} ${detail}`;
}

export function nonEmptyErrorMessage(err: unknown, fallback: string): string {
  if (err instanceof Error && err.message.trim()) {
    return err.message.trim();
  }
  return fallback;
}

export function aiConfigured(): boolean {
  return Boolean(process.env.AI_API_KEY);
}

/**
 * Throws a plain error naming the missing variable when AI_API_KEY is absent.
 * Call this at the start of any Gemini chat path to fail loudly with no fallback.
 */
export function requireAiApiKey(): void {
  if (!process.env.AI_API_KEY) {
    throw new Error('AI_API_KEY is not configured');
  }
}

/** Single path: AI_MODEL must be set explicitly (no fallback model name). */
export function resolvedAiModel(): string {
  const model = process.env.AI_MODEL?.trim();
  if (!model) {
    throw new Error('AI_MODEL is not set');
  }
  return model;
}

let loggedResolvedAiModel = false;

export function logResolvedAiModelOnce(): void {
  if (loggedResolvedAiModel || !aiConfigured()) return;
  try {
    console.info('[ai] resolved model:', resolvedAiModel());
    loggedResolvedAiModel = true;
  } catch {
    // AI not fully configured
  }
}

export async function chatCompletion(params: {
  system: string;
  messages: { role: 'user' | 'assistant' | 'system'; content: string }[];
  tools?: unknown[];
  jsonMode?: boolean;
}): Promise<{ content: string; toolCalls?: { name: string; arguments: string }[] }> {
  const key = process.env.AI_API_KEY;
  if (!key) throw new Error('AI not configured');
  const baseUrl = process.env.AI_BASE_URL || DEFAULT_AI_BASE_URL;
  logResolvedAiModelOnce();
  const model = resolvedAiModel();

  const body: Record<string, unknown> = {
    model,
    messages: [{ role: 'system', content: params.system }, ...params.messages],
  };
  if (params.tools?.length) body.tools = params.tools;
  if (params.jsonMode) body.response_format = { type: 'json_object' };

  const url = joinAiProviderUrl(baseUrl, AI_CHAT_COMPLETIONS_PATH);
  let res: Response;
  try {
    res = await fetch(url, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${key}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(body),
    });
  } catch (err) {
    throw new Error(
      fetchFailureMessage(err, `AI provider fetch failed for ${AI_CHAT_COMPLETIONS_PATH}`)
    );
  }
  if (!res.ok) {
    throw new Error(aiProviderHttpError(res.status, await res.text()));
  }
  const data = (await res.json()) as {
    choices?: {
      message?: {
        content?: string | null;
        tool_calls?: { function?: { name?: string; arguments?: string } }[];
      };
    }[];
  };
  const message = data.choices?.[0]?.message;
  return {
    content: message?.content?.trim() || '',
    toolCalls: (message?.tool_calls || [])
      .map((t) => ({
        name: t.function?.name || '',
        arguments: t.function?.arguments || '{}',
      }))
      .filter((t) => t.name),
  };
}