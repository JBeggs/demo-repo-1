'use client';

import Link from 'next/link';
import { usePathname, useSearchParams } from 'next/navigation';
import {
  STOREFRONT_OWNER_PRIMARY_NAV,
  resolveStorefrontOwnerNavId,
  type StorefrontOwnerNavId,
} from '@/lib/storefront/storefront-owner-nav';
import { cn } from '@/lib/utils';

export function StorefrontOwnerNav({ activeId }: { activeId?: StorefrontOwnerNavId }) {
  const pathname = usePathname() || '';
  const params = useSearchParams();
  const resolved =
    activeId ?? resolveStorefrontOwnerNavId(pathname, params.get('tab'));

  return (
    <nav
      aria-label="Store management"
      className="border-b border-[var(--border)] bg-[var(--surface)]"
    >
      <div className="mx-auto flex max-w-7xl gap-1 overflow-x-auto px-4 py-2">
        {STOREFRONT_OWNER_PRIMARY_NAV.map((item) => {
          const isActive = item.id === resolved;
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={isActive ? 'page' : undefined}
              className={cn(
                'shrink-0 rounded-lg px-3 py-2 text-sm font-semibold transition-colors outline-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]',
                isActive
                  ? 'bg-[var(--foreground)] text-[var(--background)]'
                  : 'text-[var(--foreground)] hover:bg-[var(--accent-soft)]'
              )}
            >
              {item.label}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}