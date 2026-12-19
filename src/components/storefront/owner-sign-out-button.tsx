'use client';

import { useAuth } from '@/lib/auth-context';
import { cn } from '@/lib/utils';

/** Accessible sign-out for /owner (storefront account nav styling). */
export function OwnerSignOutButton({ className }: { className?: string }) {
  const { isAuthenticated, logout } = useAuth();

  if (!isAuthenticated) return null;

  return (
    <button
      type="button"
      className={cn(
        'shrink-0 rounded-lg border border-[var(--border)] px-3 py-2 text-sm font-semibold text-[var(--foreground)]',
        'hover:bg-[var(--accent-soft)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]',
        className
      )}
      onClick={() => logout()}
    >
      Sign out
    </button>
  );
}
