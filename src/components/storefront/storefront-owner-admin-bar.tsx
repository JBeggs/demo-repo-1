'use client';

import Link from 'next/link';
import { usePathname, useSearchParams } from 'next/navigation';
import { Shield } from 'lucide-react';
import type { SiteConfig } from '@/lib/site-config';
import { STOREFRONT_OWNER_HEADER_AUTH_LINKS } from '@/lib/storefront/storefront-owner-account-menu';
import {
  ownerAdminBarString,
  type OwnerAdminBarNavId,
} from '@/lib/i18n/storefront-owner-admin-bar';
import { resolveStorefrontOwnerNavId } from '@/lib/storefront/storefront-owner-nav';
import { useCanManageStorefront } from '@/lib/storefront/use-can-manage-storefront';
import { isStorefrontManagerHubPath } from '@/lib/storefront/storefront-manager-hub-path';
import { cn } from '@/lib/utils';

export function StorefrontOwnerAdminBar({ config }: { config: SiteConfig }) {
  const { canManage, isLoading } = useCanManageStorefront();
  const pathname = usePathname() || '/';
  const searchParams = useSearchParams();
  const tab = searchParams.get('tab');
  const lang = config.preferredLanguage || 'en';

  if (isLoading && !canManage) return null;
  if (!canManage) return null;

  const activeId = isStorefrontManagerHubPath(pathname)
    ? resolveStorefrontOwnerNavId(pathname, tab)
    : null;

  return (
    <div
      data-testid="storefront-owner-admin-bar"
      className="w-full min-w-0 border-b border-[var(--border)] bg-[var(--foreground)] text-[var(--background)]"
    >
      <div className="mx-auto flex max-w-6xl min-w-0 items-center gap-3 px-4 py-2">
        <div className="flex shrink-0 items-center gap-2 text-xs font-semibold uppercase tracking-wide">
          <Shield className="h-4 w-4 shrink-0" aria-hidden />
          <span>{ownerAdminBarString(lang, 'ownerLabel')}</span>
        </div>
        <nav
          aria-label={ownerAdminBarString(lang, 'navAria')}
          className="flex min-w-0 flex-1 items-center gap-1 overflow-x-auto overscroll-x-contain [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        >
          {STOREFRONT_OWNER_HEADER_AUTH_LINKS.map((item) => {
            const navId = item.id as OwnerAdminBarNavId;
            const label = ownerAdminBarString(lang, navId);
            const active = activeId === item.id;
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? 'page' : undefined}
                data-testid={`storefront-owner-admin-link-${navId}`}
                className={cn(
                  'inline-flex min-h-11 shrink-0 items-center rounded-md px-3 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--foreground)]',
                  active
                    ? 'bg-[var(--background)] text-[var(--foreground)]'
                    : 'text-[var(--background)] hover:bg-[var(--background)]/15'
                )}
              >
                {label}
              </Link>
            );
          })}
        </nav>
      </div>
    </div>
  );
}