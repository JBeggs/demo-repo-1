'use client';

import { useId, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, ImagePlus, Star, Trash2 } from 'lucide-react';
import { AppImage } from '@/components/ui/app-image';
import { Button } from '@/components/ui/button';
import { MAX_PRODUCT_GALLERY_IMAGES } from '@/lib/products/product-gallery-urls';
import { cn } from '@/lib/utils';
import { IMAGE_UPLOAD_ACCEPT_ATTR, partitionImageUploadFiles } from '@/lib/uploads/image-upload-policy';
import { imageUploadRejectAlerts } from '@/lib/i18n/image-upload-messages';
import { ImageUploadLimitsHint } from '@/components/ui/image-upload-limits-hint';

export type ProductGallerySlot = {
  key: string;
  /** Existing CDN URL or blob preview URL */
  previewUrl: string;
  file?: File | null;
};

type ProductImageGalleryFieldProps = {
  label?: string;
  slots: ProductGallerySlot[];
  onChange: (slots: ProductGallerySlot[]) => void;
  disabled?: boolean;
  error?: string;
};

function newSlotKey(): string {
  return `slot-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

export function productGallerySlotsFromUrls(urls: string[]): ProductGallerySlot[] {
  return urls.map((previewUrl) => ({ key: newSlotKey(), previewUrl }));
}

export function ProductImageGalleryField({
  label = 'Product images',
  slots,
  onChange,
  disabled,
  error,
}: ProductImageGalleryFieldProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const limitsHintId = useId();
  const inputId = useId();
  const [uploadAlerts, setUploadAlerts] = useState<string[]>([]);
  const remaining = MAX_PRODUCT_GALLERY_IMAGES - slots.length;

  const addFiles = (files: FileList | null) => {
    if (!files?.length || disabled) return;
  const { accepted, rejected } = partitionImageUploadFiles(Array.from(files));
    if (rejected.length) {
      setUploadAlerts(imageUploadRejectAlerts(rejected, 'en'));
    } else {
      setUploadAlerts([]);
    }
    const next = [...slots];
    for (const file of accepted) {
      if (next.length >= MAX_PRODUCT_GALLERY_IMAGES) break;
      next.push({
        key: newSlotKey(),
        previewUrl: URL.createObjectURL(file),
        file,
      });
    }
    onChange(next);
  };

  const move = (index: number, delta: -1 | 1) => {
    const target = index + delta;
    if (target < 0 || target >= slots.length) return;
    const next = [...slots];
    const [row] = next.splice(index, 1);
    next.splice(target, 0, row);
    onChange(next);
  };

  const removeAt = (index: number) => {
    onChange(slots.filter((_, i) => i !== index));
  };

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-sm font-medium text-[var(--foreground)]">{label}</span>
        <span className="text-xs text-[var(--muted)]">
          {slots.length} / {MAX_PRODUCT_GALLERY_IMAGES} · first image is the main photo
        </span>
      </div>
      {slots.length > 0 ? (
        <ul className="flex flex-col gap-2">
          {slots.map((slot, index) => (
            <li
              key={slot.key}
              className="flex items-center gap-2 rounded-lg border border-[var(--border)] bg-[var(--surface)] p-2"
            >
              <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-md">
                <AppImage src={slot.previewUrl} alt="" fill className="object-cover" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-xs font-medium text-[var(--foreground)]">
                  {index === 0 ? (
                    <span className="inline-flex items-center gap-1">
                      <Star className="h-3 w-3 text-[var(--accent)]" aria-hidden />
                      Main image
                    </span>
                  ) : (
                    `Image ${index + 1}`
                  )}
                </p>
              </div>
              <div className="flex shrink-0 gap-1">
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="h-8 w-8 p-0"
                  disabled={disabled || index === 0}
                  aria-label="Move image earlier"
                  onClick={() => move(index, -1)}
                >
                  <ChevronLeft className="h-4 w-4" />
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="h-8 w-8 p-0"
                  disabled={disabled || index === slots.length - 1}
                  aria-label="Move image later"
                  onClick={() => move(index, 1)}
                >
                  <ChevronRight className="h-4 w-4" />
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className={cn('h-8 w-8 p-0', 'text-red-600 dark:text-red-400')}
                  disabled={disabled}
                  aria-label="Remove image"
                  onClick={() => removeAt(index)}
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-sm text-[var(--muted)]">Add at least one product photo.</p>
      )}
      <ImageUploadLimitsHint id={limitsHintId} />
      <GalleryAddButton
        disabled={disabled || remaining <= 0}
        remaining={remaining}
        inputRef={inputRef}
        inputId={inputId}
        limitsHintId={limitsHintId}
        onPick={addFiles}
      />
      {uploadAlerts.map((msg) => (
        <p key={msg} role="alert" className="text-sm text-red-600 dark:text-red-400">
          {msg}
        </p>
      ))}
      {error ? <p className="text-sm text-red-600 dark:text-red-400">{error}</p> : null}
    </div>
  );
}

function GalleryAddButton({
  disabled,
  remaining,
  inputRef,
  inputId,
  limitsHintId,
  onPick,
}: {
  disabled?: boolean;
  remaining: number;
  inputRef: React.RefObject<HTMLInputElement | null>;
  inputId: string;
  limitsHintId: string;
  onPick: (files: FileList | null) => void;
}) {
  if (remaining <= 0) {
    return (
      <p className="text-xs text-[var(--muted)]">
        Maximum {MAX_PRODUCT_GALLERY_IMAGES} images
      </p>
    );
  }

  return (
    <>
      <input
        id={inputId}
        ref={inputRef}
        type="file"
        accept={IMAGE_UPLOAD_ACCEPT_ATTR}
        aria-describedby={limitsHintId}
        multiple
        className="sr-only"
        disabled={disabled}
        onChange={(e) => {
          onPick(e.target.files);
          e.target.value = '';
        }}
      />
      <Button
        type="button"
        variant="outline"
        size="sm"
        disabled={disabled}
        onClick={() => inputRef.current?.click()}
      >
        <ImagePlus className="mr-2 h-4 w-4" />
        Add {remaining === MAX_PRODUCT_GALLERY_IMAGES ? 'images' : `up to ${remaining} more`}
      </Button>
    </>
  );
}