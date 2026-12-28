'use client';

import { useRef, useState } from 'react';
import { useTerminalInputAutoFocus } from '@/lib/onboarding/use-terminal-input-auto-focus';
import { showTerminalBlinkCursor } from '@/lib/onboarding/onboarding-terminal-command-line';
import {
  OnboardingTerminalCommandLine,
} from '@/components/onboarding/onboarding-terminal-command-line';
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
  compact,
  embedded,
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
  compact?: boolean;
  /** When true, prompt is shown by a parent visual stage — render composer only. */
  embedded?: boolean;
}) {
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const [inputFocused, setInputFocused] = useState(false);
  const displayPrompt = stripMarkdownForTerminalPrompt(prompt);

  const focusEligible = Boolean(focusInput && !inputDisabled && !readOnlyAnswer);
  useTerminalInputAutoFocus(textareaRef, focusEligible, `${prompt}|${inputDisabled}`);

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
    textareaRef.current?.focus({ preventScroll: true });
  };

  const blinkCursor = showTerminalBlinkCursor({
    ready: Boolean(showCursor),
    disabled: inputDisabled,
    empty: !inputValue,
    focused: inputFocused,
  });

  return (
    <div
      className={cn(
        embedded
          ? 'flex w-full min-w-0 flex-col pb-4'
          : cn(
              'onboarding-terminal-composer-stage mx-auto flex w-full max-w-xl min-w-0 flex-1 flex-col px-3 sm:px-4',
              compact ? 'min-h-0 justify-start py-0' : 'justify-center py-16'
            )
      )}
    >
      {!embedded ? (
        <button
          type="button"
          className={cn(
            'w-full min-w-0 cursor-text text-left text-sm leading-relaxed text-[var(--terminal-fg)] [overflow-wrap:anywhere] sm:text-base',
            (inputDisabled || readOnlyAnswer) && 'cursor-default'
          )}
          data-testid="onboarding-terminal-prompt"
          disabled={Boolean(readOnlyAnswer)}
          onClick={focusComposer}
        >
          {displayPrompt}
        </button>
      ) : null}

      {readOnlyAnswer ? (
        <p
          className="mt-4 text-sm text-[var(--terminal-muted)]"
          data-testid="onboarding-terminal-history-answer"
        >
          <span className="text-[var(--terminal-muted)]" aria-hidden>
            {'> '}
          </span>
          {readOnlyAnswer}
        </p>
      ) : (
        <>
          <OnboardingTerminalCommandLine
            className="mt-2"
            showBlinkCursor={blinkCursor}
            onActivate={focusComposer}
          >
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
              onFocus={() => setInputFocused(true)}
              onBlur={() => setInputFocused(false)}
            />
          </OnboardingTerminalCommandLine>
          {placeholder ? (
            <p className="mt-2 text-[11px] leading-snug text-[var(--terminal-placeholder)] opacity-70 sm:text-xs">
              {placeholder}
            </p>
          ) : null}
        </>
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