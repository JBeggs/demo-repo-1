'use client';

import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

interface ConfirmDialogProps {
  open: boolean;
  title: string;
  description?: string;
  confirmLabel?: string;
  cancelLabel?: string;
  isLoading?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
  children?: React.ReactNode;
}

export function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  isLoading,
  onConfirm,
  onCancel,
  children,
}: ConfirmDialogProps) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-dialog-title"
    >
      <button
        type="button"
        className="absolute inset-0 bg-[color-mix(in_srgb,var(--foreground)_50%,transparent)]"
        aria-label="Close dialog"
        onClick={onCancel}
      />
      <div
        className={cn(
          'relative z-10 w-full max-w-lg min-w-0 rounded-xl border border-[var(--border)] bg-[var(--surface-elevated)] p-6 shadow-xl',
          'max-h-[min(85vh,100dvh)] overflow-y-auto overflow-x-hidden'
        )}
      >
        <h2 id="confirm-dialog-title" className="text-lg font-semibold text-[var(--foreground)]">
          {title}
        </h2>
        {description ? <p className="mt-2 text-sm text-[var(--muted)]">{description}</p> : null}
        {children ? <div className="mt-4 min-w-0">{children}</div> : null}
        <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button type="button" variant="outline" onClick={onCancel} disabled={isLoading}>
            {cancelLabel}
          </Button>
          <Button type="button" onClick={onConfirm} isLoading={isLoading}>
            {confirmLabel}
          </Button>
        </div>
      </div>
    </div>
  );
}