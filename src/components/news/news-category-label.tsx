'use client';

import { useTheme } from '@/components/theme/theme-provider';
import { brandLinkColor } from '@/lib/theme/brand-ui';
import { cn } from '@/lib/utils';

export function NewsCategoryLabel({
  name,
  color,
  className,
}: {
  name: string;
  color: string;
  className?: string;
}) {
  const { resolvedDark } = useTheme();
  const displayColor = brandLinkColor(color, resolvedDark);
  return (
    <span
      className={cn('text-xs font-semibold uppercase', className)}
      style={{ color: displayColor }}
    >
      {name}
    </span>
  );
}