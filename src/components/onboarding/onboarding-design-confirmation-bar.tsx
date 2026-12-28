'use client';

import { uiString } from '@/lib/i18n/onboarding-ui';
import { HOMEPAGE_LAYOUTS } from '@/config/store-layout-catalog';
import { storeLayoutLabel } from '@/lib/i18n/onboarding-assistant-copy';

export function BrandColorsConfirmationBar({
  lang,
  primary,
  accent,
  onChange,
  onUndo,
  onContinue,
  canUndo,
  disabled,
}: {
  lang: string;
  primary: string;
  accent: string;
  onChange: () => void;
  onUndo: () => void;
  onContinue: () => void;
  canUndo: boolean;
  disabled?: boolean;
}) {
  return (
    <div className="mb-2 flex w-full min-w-0 max-w-full flex-wrap items-center gap-2 rounded-xl border border-indigo-100 bg-indigo-50/50 p-3 text-sm dark:border-indigo-900/50 dark:bg-indigo-950/30">
      <span className="min-w-0 text-xs font-medium text-[var(--muted)] [overflow-wrap:anywhere]">
        {uiString(lang, 'brandColoursChosen')}
      </span>
      <span className="inline-flex shrink-0 items-center gap-1">
        <span
          className="h-6 w-6 rounded-md border border-[var(--border)] shadow-sm"
          style={{ backgroundColor: primary }}
          title={primary}
        />
        <span
          className="h-6 w-6 rounded-md border border-[var(--border)] shadow-sm"
          style={{ backgroundColor: accent }}
          title={accent}
        />
      </span>
      <span className="min-w-0 break-all font-mono text-xs text-[var(--muted)]">
        {primary} · {accent}
      </span>
      <div className="flex w-full min-w-0 flex-wrap gap-2 sm:ml-auto sm:w-auto">
        <ActionButton disabled={disabled} variant="outline" onClick={onChange}>
          {uiString(lang, 'changeColours')}
        </ActionButton>
        <ActionButton disabled={disabled || !canUndo} variant="outline" onClick={onUndo}>
          {uiString(lang, 'undoColours')}
        </ActionButton>
        <ActionButton disabled={disabled} onClick={onContinue}>
          {uiString(lang, 'continueToLogo')}
        </ActionButton>
      </div>
    </div>
  );
}

export function LayoutConfirmationBar({
  lang,
  layout,
  onChange,
  onUndo,
  onContinue,
  canUndo,
  disabled,
}: {
  lang: string;
  layout: string;
  onChange: () => void;
  onUndo: () => void;
  onContinue: () => void;
  canUndo: boolean;
  disabled?: boolean;
}) {
  const entry = HOMEPAGE_LAYOUTS.find((l) => l.id === layout);
  const label = entry ? storeLayoutLabel(lang, entry.id) : layout;
  return (
    <div className="mb-2 flex w-full min-w-0 max-w-full flex-wrap items-center gap-2 rounded-xl border border-indigo-100 bg-indigo-50/50 p-3 text-sm dark:border-indigo-900/50 dark:bg-indigo-950/30">
      <span className="min-w-0 text-xs font-medium text-[var(--muted)] [overflow-wrap:anywhere]">
        {uiString(lang, 'layoutChosen')}
      </span>
      <span className="min-w-0 font-medium [overflow-wrap:anywhere]">{label}</span>
      <div className="flex w-full min-w-0 flex-wrap gap-2 sm:ml-auto sm:w-auto">
        <ActionButton disabled={disabled} variant="outline" onClick={onChange}>
          {uiString(lang, 'changeLayout')}
        </ActionButton>
        <ActionButton disabled={disabled || !canUndo} variant="outline" onClick={onUndo}>
          {uiString(lang, 'undoLayout')}
        </ActionButton>
        <ActionButton disabled={disabled} onClick={onContinue}>
          {uiString(lang, 'continueToPages')}
        </ActionButton>
      </div>
    </div>
  );
}

function ActionButton({
  children,
  onClick,
  disabled,
  variant = 'solid',
}: {
  children: React.ReactNode;
  onClick: () => void;
  disabled?: boolean;
  variant?: 'solid' | 'outline';
}) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      className={
        variant === 'solid'
          ? 'inline-flex min-h-11 items-center rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-50'
          : 'inline-flex min-h-11 items-center rounded-lg border border-[var(--border)] bg-[var(--surface)] px-4 py-2 text-xs font-medium hover:bg-[var(--background)] disabled:opacity-50'
      }
    >
      {children}
    </button>
  );
}