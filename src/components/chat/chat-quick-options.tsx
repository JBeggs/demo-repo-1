'use client';

import { useEffect, useRef } from 'react';
import { LANGUAGE_OPTIONS } from '@/lib/i18n/onboarding-languages';
import {
  wizardChoiceCardClass,
  wizardChipButtonClass,
  wizardFocusRingClass,
} from '@/lib/onboarding/wizard-selectable-option';
import { cn } from '@/lib/utils';

function quickReplyTestId(label: string): string | undefined {
  const code = LANGUAGE_OPTIONS.find((l) => l.label === label)?.code;
  return code ? `onboarding-language-${code}` : undefined;
}

export type QuickOption = {
  label: string;
  description?: string;
};

type ChatQuickOptionsProps = {
  hint: string;
  options: QuickOption[];
  variant?: 'chips' | 'cards';
  className?: string;
  onPick: (message: string) => void;
  disabled?: boolean;
  /** Maps display label to message sent (defaults to label) */
  resolveMessage?: (label: string) => string;
};

export function ChatQuickOptions({
  hint,
  options,
  variant = 'chips',
  onPick,
  disabled,
  resolveMessage,
  className,
}: ChatQuickOptionsProps) {
  const pickedRef = useRef(false);

  useEffect(() => {
    if (!disabled) pickedRef.current = false;
  }, [disabled]);

  if (!options.length) return null;

  const send = (label: string) => {
    if (disabled || pickedRef.current) return;
    pickedRef.current = true;
    const msg = resolveMessage ? resolveMessage(label) : label;
    if (msg) onPick(msg);
  };

  return (
    <div
      className={cn(
        'min-h-0 max-h-[45dvh] min-w-0 max-w-full shrink-0 space-y-2 overflow-x-hidden overflow-y-auto overscroll-y-contain border-t border-[var(--border)]/70 px-3 py-2 max-[400px]:py-1 sm:max-h-none sm:overflow-y-visible sm:px-4 sm:py-2',
        className
      )}
    >
      {hint ? (
        <p className="text-xs font-medium text-[var(--muted)] max-xl:sr-only">{hint}</p>
      ) : null}
      {variant === 'cards' ? (
        <div className="grid gap-2 sm:grid-cols-2">
          {options.map((opt, i) => (
            <button
              key={`${opt.label}-${opt.description || ''}-${i}`}
              type="button"
              disabled={disabled}
              onClick={() => send(opt.label)}
              className={cn(
                wizardChoiceCardClass(false, disabled),
                'surface-card p-3 text-sm',
                wizardFocusRingClass
              )}
            >
              <span className="font-medium text-[var(--foreground)]">{opt.label}</span>
              {opt.description && (
                <span className="mt-0.5 block text-xs text-[var(--muted)]">{opt.description}</span>
              )}
            </button>
          ))}
        </div>
      ) : (
        <div
          className="flex max-h-[9.5rem] max-w-full min-w-0 flex-wrap gap-2 overflow-y-auto overscroll-y-contain max-[400px]:max-h-[8.75rem] sm:max-h-none"
          data-testid="onboarding-quick-replies"
        >
          {options.map((opt, i) => (
            <button
              key={`${opt.label}-${i}`}
              type="button"
              disabled={disabled}
              data-testid={quickReplyTestId(opt.label)}
              onClick={() => send(opt.label)}
              className={wizardChipButtonClass(disabled)}
            >
              {opt.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}