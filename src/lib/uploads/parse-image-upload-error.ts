/** Ecommerce product image upload: `{ success: false, error: { code, message } }`. */
export function parseEcommerceImageUploadError(data: unknown): string | null {
  if (!data || typeof data !== 'object') return null;
  const root = data as Record<string, unknown>;
  const err = root.error;
  if (err && typeof err === 'object') {
    const message = (err as { message?: unknown }).message;
    if (typeof message === 'string' && message.trim()) return message.trim();
  }
  return null;
}

/** News `POST /news/media/`: DRF `{ detail: string | string[] }`. */
export function parseNewsMediaUploadError(data: unknown): string | null {
  if (!data || typeof data !== 'object') return null;
  const detail = (data as { detail?: unknown }).detail;
  if (typeof detail === 'string' && detail.trim()) return detail.trim();
  if (Array.isArray(detail)) {
    const first = detail.find((row) => typeof row === 'string' && row.trim());
    if (typeof first === 'string') return first.trim();
  }
  return null;
}

type UploadApiErrorLike = {
  data?: unknown;
  endpoint?: string;
  message?: string;
};

export function imageUploadInlineErrorMessage(err: unknown, endpointHint?: string): string {
  if (err && typeof err === 'object') {
    const e = err as UploadApiErrorLike;
    const path = e.endpoint || endpointHint || '';
    if (path.includes('/news/media')) {
      const news = parseNewsMediaUploadError(e.data);
      if (news) return news;
    }
    if (path.includes('/products/images/upload')) {
      const product = parseEcommerceImageUploadError(e.data);
      if (product) return product;
    }
    const any = parseEcommerceImageUploadError(e.data) ?? parseNewsMediaUploadError(e.data);
    if (any) return any;
  }
  if (err instanceof Error && err.message.trim()) return err.message;
  return 'Upload failed';
}