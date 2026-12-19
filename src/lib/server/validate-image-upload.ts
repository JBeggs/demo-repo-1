import {
  validateImageUploadFile,
  type ImageUploadRejectReason,
} from '@/lib/uploads/image-upload-policy';
import {
  imageUploadServerSizeError,
  imageUploadServerTypeError,
} from '@/lib/i18n/image-upload-messages';
import { showDebugErrorsEnabled } from '@/lib/server/show-debug-errors';

export type ImageUploadValidationFailure = {
  ok: false;
  status: 413 | 415;
  error: string;
  debugError?: { message: string };
  showDebugErrors?: boolean;
};

export type ImageUploadValidationResult =
  | { ok: true; fileName: string; size: number; mime: string }
  | ImageUploadValidationFailure;

export function validateImageUploadFromRequest(file: unknown): ImageUploadValidationResult {
  if (!file || typeof file !== 'object') {
    return missingFileFailure();
  }
  const name =
    'name' in file && typeof (file as { name?: unknown }).name === 'string'
      ? (file as { name: string }).name
      : 'upload';
  const size =
    'size' in file && typeof (file as { size?: unknown }).size === 'number'
      ? (file as { size: number }).size
      : 0;
  const mime =
    'type' in file && typeof (file as { type?: unknown }).type === 'string'
      ? (file as { type: string }).type
      : '';

  const checked = validateImageUploadFile({ name, type: mime, size });
  if (!checked.ok) {
    return rejectFailure(name, checked.reason, size);
  }
  return { ok: true, fileName: name, size, mime };
}

function missingFileFailure(): ImageUploadValidationFailure {
  const show = showDebugErrorsEnabled();
  return {
    ok: false,
    status: 415,
    error: imageUploadServerTypeError(),
    showDebugErrors: show,
    debugError: show ? { message: 'image_upload_missing_file' } : undefined,
  };
}

function rejectFailure(
  fileName: string,
  reason: ImageUploadRejectReason,
  size: number
): ImageUploadValidationFailure {
  const show = showDebugErrorsEnabled();
  if (reason === 'size') {
    return {
      ok: false,
      status: 413,
      error: imageUploadServerSizeError(),
      showDebugErrors: show,
      debugError: show
        ? { message: `image_upload_too_large:${fileName}:${size}` }
        : undefined,
    };
  }
  return {
    ok: false,
    status: 415,
    error: imageUploadServerTypeError(),
    showDebugErrors: show,
    debugError: show ? { message: `image_upload_invalid_type:${fileName}` } : undefined,
  };
}