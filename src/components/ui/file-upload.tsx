'use client';

import { useCallback, useId, useState, type ChangeEvent, type DragEvent } from 'react';
import { Upload, X, Image as ImageIcon } from 'lucide-react';
import { cn } from '@/lib/utils';
import { AppImage } from '@/components/ui/app-image';
import {
  IMAGE_UPLOAD_ACCEPT_ATTR,
  IMAGE_UPLOAD_MAX_BYTES,
  partitionImageUploadFiles,
  validateImageUploadFile,
} from '@/lib/uploads/image-upload-policy';
import { imageUploadRejectAlerts } from '@/lib/i18n/image-upload-messages';
import { ImageUploadLimitsHint } from '@/components/ui/image-upload-limits-hint';
import type { ScriptedChatLang } from '@/lib/i18n/scripted-chat-lang';

interface FileUploadProps {
  onFileSelect: (file: File) => void;
  accept?: string;
  maxSize?: number;
  label?: string;
  preview?: string | null;
  onRemove?: () => void;
  error?: string;
  className?: string;
  disabled?: boolean;
  lang?: ScriptedChatLang;
  limitsHintId?: string;
}

export function FileUpload({
  onFileSelect,
  accept = IMAGE_UPLOAD_ACCEPT_ATTR,
  maxSize = IMAGE_UPLOAD_MAX_BYTES,
  label = 'Upload file',
  preview,
  onRemove,
  error,
  className,
  disabled,
  lang = 'en',
  limitsHintId: limitsHintIdProp,
}: FileUploadProps) {
  const [isDragging, setIsDragging] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);
  const autoLimitsId = useId();
  const limitsHintId = limitsHintIdProp ?? autoLimitsId;
  const inputId = useId();

  const handleFile = useCallback(
    (file: File) => {
      if (disabled) return;
      setLocalError(null);
      const checked = validateImageUploadFile(file);
      if (!checked.ok) {
        const [msg] = imageUploadRejectAlerts([{ file, reason: checked.reason }], lang);
        setLocalError(msg);
        return;
      }
      if (maxSize && file.size > maxSize) {
        const [msg] = imageUploadRejectAlerts([{ file, reason: 'size' }], lang);
        setLocalError(msg);
        return;
      }
      onFileSelect(file);
    },
    [disabled, lang, maxSize, onFileSelect]
  );

  const handleFiles = useCallback(
    (files: FileList | File[]) => {
      const list = Array.from(files);
      if (!list.length) return;
      const { accepted, rejected } = partitionImageUploadFiles(list);
      if (rejected.length) {
        setLocalError(imageUploadRejectAlerts(rejected, lang).join(' '));
      } else {
        setLocalError(null);
      }
      if (accepted[0]) handleFile(accepted[0]);
    },
    [handleFile, lang]
  );

  const handleDrop = useCallback(
    (e: DragEvent<HTMLDivElement>) => {
      e.preventDefault();
      setIsDragging(false);
      const file = e.dataTransfer.files[0];
      if (file) handleFiles(e.dataTransfer.files);
    },
    [handleFiles]
  );

  const handleChange = useCallback(
    (e: ChangeEvent<HTMLInputElement>) => {
      const files = e.target.files;
      if (files?.length) handleFiles(files);
      e.target.value = '';
    },
    [handleFiles]
  );

  const displayError = error || localError;

  if (preview) {
    return (
      <div className={cn('relative', className)}>
        {label && (
          <label
            htmlFor={inputId}
            className="mb-1.5 block text-sm font-medium text-[var(--foreground)]"
          >
            {label}
          </label>
        )}
        <ImageUploadLimitsHint id={limitsHintId} lang={lang} className="mb-2 text-xs text-[var(--muted)]" />
        <div className="relative h-48 overflow-hidden rounded-lg border border-[var(--border)]">
          <AppImage src={preview} alt="Preview" fill className="object-cover" />
          {onRemove && !disabled && (
            <button
              type="button"
              onClick={onRemove}
              className="absolute right-2 top-2 rounded-full bg-[var(--surface)]/90 p-1.5 text-[var(--foreground)] shadow-sm hover:bg-[var(--surface)]"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className={className}>
      {label && (
        <label htmlFor={inputId} className="mb-1.5 block text-sm font-medium text-[var(--foreground)]">
          {label}
        </label>
      )}
      <ImageUploadLimitsHint id={limitsHintId} lang={lang} className="mb-2 text-xs text-[var(--muted)]" />
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={handleDrop}
        className={cn(
          'relative flex flex-col items-center justify-center rounded-lg border-2 border-dashed p-6 transition-colors',
          isDragging ? 'border-[var(--accent)] bg-[var(--accent-soft)]' : 'border-[var(--border)] bg-[var(--accent-soft)]',
          displayError && 'border-[var(--ring)] bg-[var(--surface)]'
        )}
      >
        <div className="flex flex-col items-center text-center">
          <div
            className={cn(
              'mb-3 flex h-12 w-12 items-center justify-center rounded-full',
              isDragging ? 'bg-[var(--accent-soft)]' : 'bg-[var(--surface)]'
            )}
          >
            {accept.includes('image') ? (
              <ImageIcon
                className={cn('h-6 w-6', isDragging ? 'text-[var(--accent)]' : 'text-[var(--muted)]')}
              />
            ) : (
              <Upload
                className={cn('h-6 w-6', isDragging ? 'text-[var(--accent)]' : 'text-[var(--muted)]')}
              />
            )}
          </div>
          <p className="mb-1 text-sm font-medium text-[var(--foreground)]">
            Drag and drop or{' '}
            <label className="cursor-pointer text-[var(--accent)] hover:underline">
              browse
              <input
                id={inputId}
                type="file"
                accept={accept}
                aria-describedby={limitsHintId}
                onChange={handleChange}
                className="sr-only"
                disabled={disabled}
              />
            </label>
          </p>
        </div>
      </div>
      {displayError ? (
        <p role="alert" className="mt-1 text-sm text-red-600 dark:text-red-400">
          {displayError}
        </p>
      ) : null}
    </div>
  );
}