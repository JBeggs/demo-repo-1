'use client';

import { useId, useState } from 'react';
import { cn } from '@/lib/utils';
import {
  aiUsagePeriodResetDate,
  aiUsageRingFraction,
  aiUsageRingTone,
  type AiUsageRingModel,
} from '@/lib/ai/ai-usage-display';
import { defaultOnboardingAiUsage } from '@/lib/ai/default-ai-usage';
import { useAiUsage } from '@/lib/ai/use-ai-usage';
import { aiUsageUiString, formatResetDate } from '@/lib/i18n/ai-usage-ui';

const TONE_STROKE: Record<'green' | 'amber' | 'red', string> = {
  green: 'stroke-emerald-500',
  amber: 'stroke-amber-500',
  red: 'stroke-red-500',
};

const SIZE_PX = { sm: 28, md: 40, lg: 52 } as const;

type AiUsageRingProps = {
  usage: AiUsageRingModel;
  language?: string;
  size?: keyof typeof SIZE_PX;
  className?: string;
};

export function AiUsageRing({
  usage,
  language = 'en',
  size = 'md',
  className,
}: AiUsageRingProps) {
  const tipId = useId();
  const [open, setOpen] = useState(false);
  const px = SIZE_PX[size];
  const stroke = Math.max(3, Math.round(px * 0.12));
  const radius = (px - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const fraction = aiUsageRingFraction(usage.monthlyUsed, usage.monthlyLimit);
  const tone = aiUsageRingTone(usage.monthlyUsed, usage.monthlyLimit);
  const offset = circumference * (1 - fraction);
  const resetDate = aiUsagePeriodResetDate(usage.periodKey);

  const countLabel = aiUsageUiString(language, 'usageCountLabel', {
    used: usage.monthlyUsed,
    limit: usage.monthlyLimit,
  });
  const ariaLabel = aiUsageUiString(language, 'ariaUsage', {
    used: usage.monthlyUsed,
    limit: usage.monthlyLimit,
  });

  const tooltipLines = [
    aiUsageUiString(language, 'tooltipTitle'),
    aiUsageUiString(language, 'tooltipCounts'),
    resetDate
      ? aiUsageUiString(language, 'tooltipReset', {
          date: formatResetDate(resetDate, language),
        })
      : null,
    usage.creditBalance > 0
      ? aiUsageUiString(language, 'tooltipCredits', { credits: usage.creditBalance })
      : null,
  ].filter(Boolean) as string[];

  const labelVisible = true;
  const compactLabel = size === 'sm';

  return (
    <div
      className={cn('relative inline-flex items-center gap-2', className)}
      onMouseEnter={() => setOpen(true)}
      onMouseLeave={() => setOpen(false)}
      onFocus={() => setOpen(true)}
      onBlur={() => setOpen(false)}
    >
      <button
        type="button"
        className="inline-flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-lg p-0.5 text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)]"
        aria-label={ariaLabel}
        aria-describedby={tipId}
        onClick={() => setOpen((v) => !v)}
      >
        <svg
          width={px}
          height={px}
          viewBox={`0 0 ${px} ${px}`}
          className="-rotate-90 shrink-0"
          aria-hidden
        >
          <circle
            cx={px / 2}
            cy={px / 2}
            r={radius}
            fill="none"
            className="stroke-[var(--border)]"
            strokeWidth={stroke}
          />
          <circle
            cx={px / 2}
            cy={px / 2}
            r={radius}
            fill="none"
            className={TONE_STROKE[tone]}
            strokeWidth={stroke}
            strokeDasharray={circumference}
            strokeDashoffset={offset}
            strokeLinecap="round"
          />
        </svg>
        {labelVisible && (
          <span
            className={cn(
              'font-medium text-[var(--foreground)]',
              compactLabel ? 'text-[10px] leading-tight' : size === 'lg' ? 'text-sm' : 'text-xs'
            )}
          >
            {compactLabel ? `${usage.monthlyUsed}/${usage.monthlyLimit}` : countLabel}
            {!compactLabel && usage.creditBalance > 0 && (
              <span className="ml-1 text-[var(--muted)]">+{usage.creditBalance}</span>
            )}
          </span>
        )}
      </button>
      {open && (
        <div
          id={tipId}
          role="tooltip"
          className={cn(
            'absolute top-full z-50 mt-2 max-w-xs rounded-lg border border-[var(--border)] bg-[var(--surface)] p-3 text-xs shadow-lg',
            'text-[var(--foreground)]',
            size === 'sm' ? 'right-0' : 'left-0'
          )}
        >
          {tooltipLines.map((line, i) => (
            <p key={i} className={i > 0 ? 'mt-1.5 text-[var(--muted)]' : 'font-medium'}>
              {line}
            </p>
          ))}
        </div>
      )}
    </div>
  );
}

export function AiUsageRingLive({
  language = 'en',
  size = 'md',
  className,
  ownerHeaders,
}: {
  language?: string;
  size?: keyof typeof SIZE_PX;
  className?: string;
  ownerHeaders?: () => Record<string, string>;
}) {
  const { usage, loading } = useAiUsage({ ownerHeaders });
  const display = usage ?? defaultOnboardingAiUsage();
  return (
    <AiUsageRing
      usage={display}
      language={language}
      size={size}
      className={cn(loading && 'opacity-80', className)}
    />
  );
}