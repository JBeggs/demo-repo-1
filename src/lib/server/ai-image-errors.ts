export type AiImageErrorCode =
  | 'image_api_key_missing'
  | 'image_model_unavailable'
  | 'image_allowance_exceeded'
  | 'image_timeout'
  | 'image_request_too_large'
  | 'image_content_filtered'
  | 'image_run_failed'
  | 'image_provider_error';

export class AiImageGenerationError extends Error {
  code: AiImageErrorCode;
  providerStatus?: number;
  providerCode?: string;
  providerMessage?: string;

  constructor(
    code: AiImageErrorCode,
    message: string,
    meta?: { providerStatus?: number; providerCode?: string; providerMessage?: string }
  ) {
    super(message);
    this.name = 'AiImageGenerationError';
    this.code = code;
    if (meta?.providerStatus !== undefined) this.providerStatus = meta.providerStatus;
    if (meta?.providerCode) this.providerCode = meta.providerCode;
    if (meta?.providerMessage) this.providerMessage = meta.providerMessage;
  }
}

function parseProviderPayload(text: string): {
  code?: string;
  message?: string;
  type?: string;
} {
  try {
    const json = JSON.parse(text) as {
      error?: { code?: string; message?: string; type?: string };
    };
    return {
      code: json.error?.code,
      message: json.error?.message,
      type: json.error?.type,
    };
  } catch {
    return { message: text.slice(0, 500) };
  }
}

export function classifyImageProviderFailure(
  status: number,
  bodyText: string
): AiImageGenerationError {
  const parsed = parseProviderPayload(bodyText);
  const combined = `${parsed.code || ''} ${parsed.type || ''} ${parsed.message || ''} ${bodyText}`.toLowerCase();

  const meta = {
    providerStatus: status,
    providerCode: parsed.code || parsed.type,
    providerMessage: parsed.message,
  };

  if (status === 401 || status === 403 || combined.includes('invalid api key')) {
    return new AiImageGenerationError(
      'image_api_key_missing',
      'Image service key not configured',
      meta
    );
  }
  if (
    status === 404 ||
    combined.includes('model_not_found') ||
    combined.includes('does not exist') ||
    combined.includes('not available')
  ) {
    return new AiImageGenerationError('image_model_unavailable', 'Model unavailable', meta);
  }
  if (
    combined.includes('content_policy') ||
    combined.includes('content filter') ||
    combined.includes('safety') ||
    combined.includes('blocked') ||
    combined.includes('moderation')
  ) {
    return new AiImageGenerationError('image_content_filtered', 'Content filtered', meta);
  }
  if (status === 429 || combined.includes('rate limit')) {
    return new AiImageGenerationError('image_provider_error', 'Rate limited', meta);
  }
  return new AiImageGenerationError('image_provider_error', 'Provider error', meta);
}

export function classifyCursorAgentCreateFailure(err: unknown): AiImageGenerationError {
  if (err instanceof AiImageGenerationError) return err;
  const msg = err instanceof Error ? err.message : String(err);
  const low = msg.toLowerCase();
  if (low.includes('cursor_api_key') || low.includes('not configured')) {
    return new AiImageGenerationError('image_api_key_missing', 'Cursor API key not configured');
  }
  if (
    low.includes('model') &&
    (low.includes('not found') || low.includes('unavailable') || low.includes('validation'))
  ) {
    return new AiImageGenerationError('image_model_unavailable', 'Cursor model unavailable');
  }
  if (/abort|timeout|timed out/i.test(msg)) {
    return new AiImageGenerationError('image_timeout', 'Cursor request timed out');
  }
  if (/\b429\b/.test(msg) || low.includes('rate limit') || low.includes('too many requests')) {
    return new AiImageGenerationError('image_provider_error', 'Cursor rate limited', {
      providerStatus: 429,
      providerMessage: msg.slice(0, 300),
    });
  }
  return new AiImageGenerationError('image_run_failed', msg.slice(0, 500));
}

export function classifyImageThrownError(err: unknown): AiImageGenerationError {
  if (err instanceof AiImageGenerationError) return err;
  if (err instanceof Error && err.name === 'AbortError') {
    return new AiImageGenerationError('image_timeout', 'Timeout');
  }
  const msg = err instanceof Error ? err.message : String(err);
  if (/abort|timeout|timed out/i.test(msg)) {
    return new AiImageGenerationError('image_timeout', 'Timeout');
  }
  return new AiImageGenerationError('image_provider_error', msg);
}