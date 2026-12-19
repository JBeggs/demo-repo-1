'use client';

import Link from 'next/link';
import { Pencil } from 'lucide-react';
import { useCanManageStorefront } from '@/lib/storefront/use-can-manage-storefront';

export function ManagerProductEditLink({ productId }: { productId: string }) {
  const { canManage, isLoading } = useCanManageStorefront();
  if (isLoading || !canManage) return null;

  return (
    <Link
      href={`/products/edit/${encodeURIComponent(productId)}`}
      className="inline-flex items-center gap-1 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1.5 text-xs font-semibold text-[var(--foreground)] shadow-sm hover:bg-[var(--accent-soft)]"
    >
      <Pencil className="h-3.5 w-3.5" aria-hidden />
      Edit product
    </Link>
  );
}