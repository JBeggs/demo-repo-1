'use client';

import { useEffect, useRef } from 'react';
import { cn } from '@/lib/utils';
import { stripMarkdownForTerminalPrompt } from '@/lib/onboarding/onboarding-chat-turns';
import { OnboardingDebugErrorToggle } from '@/components/onboarding/onboarding-debug-error-toggle';
import type { OnboardingClientDebugError } from '@/lib/onboarding/onboarding-debug-types';
import { ChatQuickOptions } from '@/components/chat/chat-quick-options';

export function OnboardingTerminalPrompt({
  prompt,
  placeholder,
  readOnlyAnswer,
  inputValue,
  onInputChange,
  onSubmit,
  inputDisabled,
  showCursor,
  maxLength,
  quickOptions,
  quickOptionsHint,
  quickOptionsVariant,
  quickOptionsDisabled,
  onQuickPick,
  error,
  errorDebug,
  showDebugErrors,
  chatLang,
  focusInput,
}: {
  prompt: string;
  placeholder: string;
  readOnlyAnswer?: string | null;
  inputValue: string;
  onInputChange: (value: string) => void;
  onSubmit: (message: string) => void;
  inputDisabled?: boolean;
  showCursor?: boolean;
  maxLength?: number;
  quickOptions?: { label: string }[];
  quickOptionsHint: string;
  quickOptionsVariant?: 'chips' | 'cards';
  quickOptionsDisabled?: boolean;
  onQuickPick?: (label: string) => void;
  error?: string | null;
  errorDebug?: OnboardingClientDebugError | null;
  showDebugErrors: boolean;
  chatLang: string;
  focusInput?: boolean;
}) {
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const displayPrompt = stripMarkdownForTerminalPrompt(prompt);

  useEffect(() => {
    if (!focusInput || inputDisabled || readOnlyAnswer) return;
    const t = window.setTimeout(() => textareaRef.current?.focus(), 0);
    return () => window.clearTimeout(t);
  }, [focusInput, inputDisabled, readOnlyAnswer, prompt]);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      const trimmed = inputValue.trim();
      if (!trimmed || inputDisabled) return;
      onSubmit(trimmed);
    }
  };

  const focusComposer = () => {
    if (inputDisabled || readOnlyAnswer) return;
    textareaRef.current?.focus();
  };

  return (
    <div className="mx-auto flex w-full max-w-xl min-w-0 flex-1 flex-col justify-center px-3 py-16 sm:px-4">
      <button
        type="button"
        className={cn(
          'min-h-11 w-full cursor-text text-left text-sm leading-relaxed text-[var(--terminal-fg)] sm:text-base',
          (inputDisabled || readOnlyAnswer) && 'cursor-default'
        )}
        data-testid="onboarding-terminal-prompt"
        disabled={Boolean(readOnlyAnswer)}
        onClick={focusComposer}
      >
        {displayPrompt}
      </button>
      {showCursor && !readOnlyAnswer ? (
        <p className="mt-1 text-sm text-[var(--terminal-muted)]" aria-hidden>
          {'> '}
          <span className="onboarding-terminal-cursor">_</span>
        </p>
      ) : null}

      {readOnlyAnswer ? (
        <p
          className="mt-4 border-l-2 border-[var(--terminal-border)] pl-3 text-sm text-[var(--terminal-muted)]"
          data-testid="onboarding-terminal-history-answer"
        >
          {readOnlyAnswer}
        </p>
      ) : (
        <div className="mt-4 min-h-11 min-w-0 py-1" onClick={focusComposer} role="presentation">
          <textarea
            ref={textareaRef}
            rows={2}
            value={inputValue}
            maxLength={maxLength}
            disabled={inputDisabled}
            aria-label={placeholder}
            className={cn(
              'min-h-11 w-full min-w-0 bg-transparent py-2 text-sm leading-relaxed sm:text-base',
              inputDisabled && 'opacity-50'
            )}
            data-testid="onboarding-terminal-input"
            onChange={(e) => onInputChange(e.target.value)}
            onKeyDown={handleKeyDown}
          />
          {placeholder ? (
            <p className="mt-2 text-[11px] leading-snug text-[var(--terminal-placeholder)] opacity-70 sm:text-xs">
              {placeholder}
            </p>
          ) : null}
        </div>
      )}

      {error ? (
        <div role="alert" className="mt-4 text-sm text-red-600 dark:text-red-400">
          <p className="whitespace-pre-wrap">{error}</p>
          <OnboardingDebugErrorToggle
            lang={chatLang}
            showDebugErrors={showDebugErrors ?? false}
            debug={errorDebug ?? null}
          />
        </div>
      ) : null}

      {!readOnlyAnswer && quickOptions && quickOptions.length > 0 && onQuickPick ? (
        <ChatQuickOptions
          hint={quickOptionsHint ?? ''}
          options={quickOptions}
          variant={quickOptionsVariant}
          disabled={quickOptionsDisabled}
          className="mt-4 border-0 bg-transparent p-0 [&_button]:border-[var(--terminal-border)] [&_button]:bg-transparent [&_button]:text-[var(--terminal-fg)]"
          onPick={onQuickPick}
        />
      ) : null}
    </div>
  );
}