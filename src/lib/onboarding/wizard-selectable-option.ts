import { cn } from '@/lib/utils';

/** Visible keyboard focus (WCAG 2.2 focus appearance). */
export const wizardFocusRingClass =
  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--background)]';

export const wizardClickableHoverClass =
  'cursor-pointer transition hover:border-[var(--accent)] hover:bg-[var(--accent-soft)] hover:shadow-md hover:-translate-y-0.5 ' +
  // Pressed state: touch screens have no hover, so a tap must still show feedback.
  'active:translate-y-0 active:scale-[0.985] active:border-[var(--accent)] active:bg-[var(--accent-soft)] active:shadow-sm';

export function wizardRadioCardClass(selected: boolean, disabled?: boolean) {
  return cn(
    'relative w-full min-h-11 text-left rounded-xl border',
    wizardFocusRingClass,
    wizardClickableHoverClass,
    selected
      ? 'border-2 border-[var(--accent)] bg-[var(--accent-soft)] shadow-md'
      : 'border border-[var(--border)]',
    disabled && 'pointer-events-none opacity-50'
  );
}

export function wizardToggleSegmentClass(selected: boolean) {
  return cn(
    'inline-flex min-h-11 min-w-0 flex-1 basis-0 cursor-pointer items-center justify-center rounded-md px-2 py-1.5 text-center text-[11px] font-medium leading-tight [overflow-wrap:anywhere] transition max-[400px]:text-[10px] sm:px-3 sm:py-2 sm:text-xs',
    wizardFocusRingClass,
    !selected &&
      'text-[var(--muted)] hover:bg-[var(--accent-soft)] hover:text-[var(--foreground)] active:bg-[var(--accent-soft)] active:text-[var(--foreground)] active:scale-[0.97]',
    selected && 'bg-[var(--accent)] font-semibold text-[var(--background)] shadow-sm'
  );
}

export function wizardChoiceCardClass(selected: boolean, disabled?: boolean) {
  return cn(
    'relative flex w-full min-h-11 flex-col rounded-lg border p-2 text-left',
    wizardFocusRingClass,
    wizardClickableHoverClass,
    selected
      ? 'border-2 border-[var(--accent)] bg-[var(--accent-soft)] shadow-md'
      : 'border border-[var(--border)] bg-[var(--surface)]',
    disabled && 'pointer-events-none opacity-50'
  );
}

export function wizardChipButtonClass(disabled?: boolean) {
  return cn(
    'chat-chip min-h-11 max-w-[min(100%,18rem)] shrink-0 cursor-pointer truncate rounded-full px-3.5 py-2 text-xs font-medium shadow-sm transition-colors',
    wizardFocusRingClass,
    'hover:border-[var(--accent)] hover:bg-[var(--accent-soft)] hover:shadow-md',
    'active:border-[var(--accent)] active:bg-[var(--accent-soft)] active:scale-[0.97]',
    disabled && 'pointer-events-none opacity-50'
  );
}