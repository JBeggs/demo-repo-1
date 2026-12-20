'use client';

import Link from 'next/link';
import { STOREFRONT_OWNER_HEADER_AUTH_LINKS } from '@/lib/storefront/storefront-owner-account-menu';
import { useCanManageStorefront } from '@/lib/storefront/use-can-manage-storefront';
import { cn } from '@/lib/utils';

type LinkRowProps = {
  className?: string;
  linkClassName?: string;
  onNavigate?: () => void;
  layout?: 'row' | 'stack';
};

/** Visible manager links for tests and SSR fixtures. */
export function StorefrontManagerHeaderLinks({
  className,
  linkClassName,
  onNavigate,
  layout = 'row',
}: LinkRowProps) {
  const base =
    linkClassName ??
    'shrink-0 text-sm font-semibold text-[var(--muted)] hover:text-[var(--foreground)]';

  return (
    <nav
      aria-label="Store management"
      className={cn(
        layout === 'row'
          ? 'flex max-w-[min(100%,42rem)] items-center gap-3 overflow-x-auto pb-0.5 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden'
          : 'flex flex-col gap-1',
        className
      )}
    >
      {STOREFRONT_OWNER_HEADER_AUTH_LINKS.map((item) => (
        <Link
          key={item.href}
          href={item.href}
          className={cn(
            base,
            layout === 'stack' && 'rounded-lg px-3 py-2 text-[var(--foreground)] hover:bg-[var(--accent-soft)]'
          )}
          onClick={onNavigate}
        >
          {item.label}
        </Link>
      ))}
    </nav>
  );
}

/** Main header auth links — visible outside the Account dropdown. */
export function StorefrontHeaderAuthLinks({
  className,
  linkClassName,
  onNavigate,
}: LinkRowProps) {
  const { canManage, isAuthenticated, isLoading } = useCanManageStorefront();

  if (isLoading && !canManage) return null;

  const base =
    linkClassName ??
    'text-sm font-semibold text-[var(--muted)] hover:text-[var(--foreground)]';

  if (canManage) {
    return null;
  }

  if (isAuthenticated) {
    return (
      <div className={cn('flex items-center gap-4', className)}>
        <Link href="/account" className={base} onClick={onNavigate}>
          My account
        </Link>
        <Link href="/account#orders" className={base} onClick={onNavigate}>
          My orders
        </Link>
      </div>
    );
  }

  return null;
}