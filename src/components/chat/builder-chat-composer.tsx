'use client';

import {
  useCallback,
  useLayoutEffect,
  useRef,
  useState,
  type FormEvent,
  type KeyboardEvent,
  type ReactNode,
} from 'react';
import { cn } from '@/lib/utils';
import { uiString } from '@/lib/i18n/onboarding-ui';
import {
  CHAT_COMPOSER_MAX_ROWS,
  messageForSend,
  shouldSubmitChatOnEnter,
} from '@/lib/chat/chat-composer';

type BuilderChatComposerProps = {
  value: string;
  onChange: (value: string) => void;
  onSend: (message: string) => void;
  disabled?: boolean;
  placeholder?: string;
  language?: string;
  className?: string;
  formClassName?: string;
  /** Voice controls, send button, etc. */
  trailing?: ReactNode;
  ariaLabel?: string;
  /** Input + trailing controls on one row (mobile onboarding). */
  compactRow?: boolean;
  maxLength?: number;
  charCountTone?: 'default' | 'warning' | 'limit';
};

const LINE_HEIGHT_PX = 22;
const VERTICAL_PADDING_PX = 16;

export function BuilderChatComposer({
  value,
  onChange,
  onSend,
  disabled,
  placeholder,
  language = 'en',
  className,
  formClassName,
  trailing,
  ariaLabel,
  compactRow,
  maxLength,
  charCountTone = 'default',
}: BuilderChatComposerProps) {
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const composingRef = useRef(false);
  const [composing, setComposing] = useState(false);

  const maxHeightPx = LINE_HEIGHT_PX * CHAT_COMPOSER_MAX_ROWS + VERTICAL_PADDING_PX;

  const resize = useCallback(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = 'auto';
    const next = Math.min(el.scrollHeight, maxHeightPx);
    el.style.height = `${next}px`;
    el.style.overflowY = el.scrollHeight > maxHeightPx ? 'auto' : 'hidden';
  }, [maxHeightPx]);

  useLayoutEffect(() => {
    resize();
  }, [value, resize]);

  const submit = useCallback(() => {
    const message = messageForSend(value);
    if (!message || disabled) return;
    onSend(message);
  }, [disabled, onSend, value]);

  const onFormSubmit = (e: FormEvent) => {
    e.preventDefault();
    submit();
  };

  const onKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    const isComposing = composingRef.current || composing || e.nativeEvent.isComposing;
    if (shouldSubmitChatOnEnter(e.key, e.shiftKey, isComposing)) {
      e.preventDefault();
      submit();
    }
  };

  return (
    <div className={cn('min-w-0 flex-1', className)}>
      <form
        className={cn(
          'flex gap-2',
          compactRow ? 'flex-row items-end' : 'flex-col sm:flex-row sm:items-end',
          formClassName
        )}
        onSubmit={onFormSubmit}
      >
        <textarea
          ref={textareaRef}
          rows={1}
          value={value}
          onChange={(e) => {
            let next = e.target.value;
            if (maxLength !== undefined && next.length > maxLength) {
              next = next.slice(0, maxLength);
            }
            onChange(next);
          }}
          maxLength={maxLength}
          onKeyDown={onKeyDown}
          onCompositionStart={() => {
            composingRef.current = true;
            setComposing(true);
          }}
          onCompositionEnd={() => {
            composingRef.current = false;
            setComposing(false);
          }}
          placeholder={placeholder}
          disabled={disabled}
          aria-label={ariaLabel}
          className={cn(
            'min-h-11 w-full min-w-0 max-w-full resize-none rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-base text-[var(--foreground)] [overflow-wrap:anywhere] sm:min-h-[2.5rem]',
            'placeholder:text-[var(--muted)] focus:border-[var(--accent)] focus:outline-none focus:ring-2 focus:ring-[var(--ring)]',
            disabled && 'cursor-not-allowed opacity-60'
          )}
        />
        {trailing}
      </form>
      <div className="mt-1 flex items-center justify-between gap-2 text-xs">
        {maxLength !== undefined ? (
          <span
            data-testid="composer-char-counter"
            className={cn(
              'font-medium tabular-nums',
              charCountTone === 'limit' && 'text-red-700 dark:text-red-300',
              charCountTone === 'warning' && 'text-amber-800 dark:text-amber-200',
              charCountTone === 'default' && 'text-[var(--muted)]'
            )}
            aria-live="polite"
          >
            {value.length}/{maxLength}
          </span>
        ) : (
          <span />
        )}
        <p className="hidden text-[var(--muted)] sm:block">
          {uiString(language, 'shiftEnterNewLine')}
        </p>
      </div>
    </div>
  );
}