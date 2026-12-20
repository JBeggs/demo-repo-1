/**
 * Shared image upload limits for onboarding, owner, and news flows.
 * Matches 3pillars-backend settings (IMAGE_UPLOAD_MAX_BYTES, kinds jpeg/png/webp/svg).
 */

export const IMAGE_UPLOAD_MAX_BYTES = 5 * 1024 * 1024;

export const IMAGE_UPLOAD_ALLOWED_MIMES = [
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/svg+xml',
] as const;

export type ImageUploadAllowedMime = (typeof IMAGE_UPLOAD_ALLOWED_MIMES)[number];

/** HTML `accept` for file inputs. */
export const IMAGE_UPLOAD_ACCEPT_ATTR = IMAGE_UPLOAD_ALLOWED_MIMES.join(',');

export const IMAGE_UPLOAD_ALLOWED_EXTENSIONS = ['.jpg', '.jpeg', '.png', '.webp', '.svg'] as const;

export type ImageUploadRejectReason = 'type' | 'size';

export function imageUploadExtension(fileName: string): string {
  const trimmed = fileName.trim();
  const dot = trimmed.lastIndexOf('.');
  if (dot < 0) return '';
  return trimmed.slice(dot).toLowerCase();
}

export function normalizeImageUploadMime(mime: string): string {
  const m = mime.trim().toLowerCase();
  if (m === 'image/jpg') return 'image/jpeg';
  return m;
}

export function isAllowedImageUploadMime(mime: string): boolean {
  const m = normalizeImageUploadMime(mime);
  return (IMAGE_UPLOAD_ALLOWED_MIMES as readonly string[]).includes(m);
}

export function isAllowedImageUploadExtension(fileName: string): boolean {
  const ext = imageUploadExtension(fileName);
  if (!ext) return false;
  return (IMAGE_UPLOAD_ALLOWED_EXTENSIONS as readonly string[]).includes(ext);
}

export function isAllowedImageUploadDataUrl(dataUrl: string): boolean {
  const m = dataUrl.match(/^data:(image\/[a-z0-9.+-]+);base64,/i);
  if (!m) return false;
  return isAllowedImageUploadMime(m[1]);
}

export function validateImageUploadFile(file: {
  name: string;
  type?: string;
  size: number;
}): { ok: true } | { ok: false; reason: ImageUploadRejectReason } {
  const mime = (file.type || '').trim();
  const mimeOk = mime ? isAllowedImageUploadMime(mime) : false;
  const extOk = isAllowedImageUploadExtension(file.name);
  if (mime) {
    if (!mimeOk) return { ok: false, reason: 'type' };
    if (!extOk) return { ok: false, reason: 'type' };
  } else if (!extOk) {
    return { ok: false, reason: 'type' };
  }
  if (file.size > IMAGE_UPLOAD_MAX_BYTES) return { ok: false, reason: 'size' };
  return { ok: true };
}

export function partitionImageUploadFiles(files: File[]): {
  accepted: File[];
  rejected: Array<{ file: File; reason: ImageUploadRejectReason }>;
} {
  const accepted: File[] = [];
  const rejected: Array<{ file: File; reason: ImageUploadRejectReason }> = [];
  for (const file of files) {
    const result = validateImageUploadFile(file);
    if (result.ok) accepted.push(file);
    else rejected.push({ file, reason: result.reason });
  }
  return { accepted, rejected };
}

export function formatMegabytes(bytes: number): string {
  const mb = bytes / (1024 * 1024);
  if (mb >= 10) return `${Math.round(mb)} MB`;
  return `${mb.toFixed(1)} MB`;
}