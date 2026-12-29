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

const AI_QUOTA_BODY_MARKERS = [
  'resource_exhausted',
  'insufficient_quota',
  'rate_limit_exceeded',
  'quota exceeded',
] as const;

/** True only for HTTP 429 or response bodies that clearly indicate quota exhaustion. */
export function isAiQuotaExceededResponse(status: number, bodyText: string): boolean {
  if (status === 429) return true;
  const lower = bodyText.toLowerCase();
  return AI_QUOTA_BODY_MARKERS.some((marker) => lower.includes(marker));
}

function aiFallbackConfigured():
  | { key: string; baseUrl: string; model: string }
  | null {
  const key = process.env.AI_FALLBACK_API_KEY?.trim();
  const baseUrl = process.env.AI_FALLBACK_BASE_URL?.trim();
  const model = process.env.AI_FALLBACK_MODEL?.trim();
  if (!key || !baseUrl || !model) return null;
  return { key, baseUrl, model };
}

type ChatCompletionJson = {
  choices?: {
    message?: {
      content?: string | null;
      tool_calls?: { function?: { name?: string; arguments?: string } }[];
    };
  }[];
};

function parseChatCompletionPayload(data: ChatCompletionJson): {
  content: string;
  toolCalls?: { name: string; arguments: string }[];
} {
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

async function postChatCompletion(
  url: string,
  apiKey: string,
  body: Record<string, unknown>
): Promise<Response> {
  try {
    return await fetch(url, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(body),
    });
  } catch (err) {
    throw new Error(
      fetchFailureMessage(err, `AI provider fetch failed for ${AI_CHAT_COMPLETIONS_PATH}`)
    );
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
  const res = await postChatCompletion(url, key, body);
  if (!res.ok) {
    const primaryBodyText = await res.text();
    const fallback = aiFallbackConfigured();
    if (isAiQuotaExceededResponse(res.status, primaryBodyText) && fallback) {
      console.warn(
        '[ai] primary provider quota exceeded; switching to fallback provider',
        {
          primaryStatus: res.status,
          primaryModel: model,
          fallbackModel: fallback.model,
          fallbackBaseUrl: fallback.baseUrl,
        }
      );
      const fallbackBody = { ...body, model: fallback.model };
      const fallbackUrl = joinAiProviderUrl(fallback.baseUrl, AI_CHAT_COMPLETIONS_PATH);
      let fallbackRes: Response;
      try {
        fallbackRes = await postChatCompletion(fallbackUrl, fallback.key, fallbackBody);
      } catch (err) {
        const detail = nonEmptyErrorMessage(err, 'unknown network error');
        throw new Error(
          `Primary AI provider quota exceeded (${res.status}). Fallback provider request failed: ${detail}`
        );
      }
      if (!fallbackRes.ok) {
        const fallbackBodyText = await fallbackRes.text();
        throw new Error(
          `Primary AI provider quota exceeded (${res.status}). Fallback provider failed: ${aiProviderHttpError(fallbackRes.status, fallbackBodyText)}`
        );
      }
      const fallbackData = (await fallbackRes.json()) as ChatCompletionJson;
      return parseChatCompletionPayload(fallbackData);
    }
    throw new Error(aiProviderHttpError(res.status, primaryBodyText));
  }
  const data = (await res.json()) as ChatCompletionJson;
  return parseChatCompletionPayload(data);
}