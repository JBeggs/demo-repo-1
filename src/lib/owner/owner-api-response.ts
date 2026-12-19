export function ownerFetchErrorMessage(status: number, path: string, body: unknown): string {
  const data = body as { error?: string } | null;
  // The server's own sentence says what actually went wrong; the generic line is only for bodies with none.
  if (typeof data?.error === 'string' && data.error.trim()) {
    return data.error.trim();
  }
  return `Backend returned ${status} for ${path}.`;
}

/** Parses a failed ownerFetch response body once (do not call on 2xx). */
export async function parseOwnerFetchError(
  res: Response,
  path: string
): Promise<{ error: string; status: number }> {
  const data = await res.json().catch(() => ({}));
  return { error: ownerFetchErrorMessage(res.status, path, data), status: res.status };
}

export type OwnerFetchJsonResult<T> =
  | { ok: true; data: T }
  | { ok: false; error: string; status: number };

/** Reads JSON once: error body when !res.ok, success body when res.ok. */
export async function readOwnerFetchJson<T>(
  res: Response,
  path: string
): Promise<OwnerFetchJsonResult<T>> {
  if (!res.ok) {
    return parseOwnerFetchError(res, path).then(({ error, status }) => ({
      ok: false as const,
      error,
      status,
    }));
  }
  const data = (await res.json().catch(() => null)) as T;
  return { ok: true, data };
}

export function ownerFetchNetworkErrorMessage(err: unknown): string {
  if (err instanceof Error && err.message.trim()) {
    return err.message;
  }
  return 'Network request failed';
}