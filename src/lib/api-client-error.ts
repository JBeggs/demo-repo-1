function isHtmlBody(message: string): boolean {
  const trimmed = message.trim().toLowerCase();
  return trimmed.startsWith('<!doctype html') || trimmed.startsWith('<html');
}

export function formatClientApiError(error: unknown): string {
  if (
    error &&
    typeof error === 'object' &&
    (error as { name?: string }).name === 'ApiError'
  ) {
    const apiErr = error as { status: number; message: string; endpoint?: string };
    if (apiErr.endpoint) {
      return `Backend returned ${apiErr.status} for ${apiErr.endpoint}.`;
    }
    if (isHtmlBody(apiErr.message)) {
      return apiErr.status
        ? `Backend returned ${apiErr.status} for the API.`
        : 'Backend returned an HTML error page.';
    }
    return apiErr.message;
  }
  if (error instanceof Error) {
    if (error.message === 'Failed to fetch') {
      return 'Network error. Check your connection and try again.';
    }
    if (isHtmlBody(error.message)) {
      return 'Backend returned an HTML error page.';
    }
    return error.message;
  }
  return 'Request failed';
}