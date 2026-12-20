'use client';

import { Suspense } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useEffect } from 'react';
import { useAuth } from '@/lib/auth-context';
import { loginUrlWithReturn } from '@/lib/auth-redirect';
import {
  STOREFRONT_OWNER_ACCESS_DENIED_MESSAGE,
  resolveStorefrontOwnerPageAccess,
} from '@/lib/storefront/storefront-owner-page-access';
import { StorefrontOwnerNav } from '@/components/storefront/storefront-owner-nav';
import { ProductsManager } from '@/components/products/products-manager';
import { Button } from '@/components/ui/button';

type TabId = 'quick' | 'list' | 'bulk';

export function OwnerProductsPageClient({
  initialTab = 'list',
  initialEditProductId,
}: {
  initialTab?: TabId;
  initialEditProductId?: string;
}) {
  const router = useRouter();
  const { isAuthenticated, isLoading, canManageCompany } = useAuth();

  const access = resolveStorefrontOwnerPageAccess({
    authLoading: isLoading,
    isAuthenticated,
    canManage: canManageCompany,
  });

  useEffect(() => {
    if (access === 'sign_in') {
      router.replace(loginUrlWithReturn('/products'));
    }
  }, [access, router]);

  if (access === 'loading') {
    return <p className="py-8 text-center text-sm text-[var(--muted)]">Loading…</p>;
  }

  if (access === 'sign_in') {
    return <p className="py-8 text-center text-sm text-[var(--muted)]">Redirecting to sign in…</p>;
  }

  if (access === 'denied') {
    return (
      <div className="mx-auto max-w-lg rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-8 text-center">
        <h1 className="text-xl font-semibold">Access not allowed</h1>
        <p className="mt-2 text-sm text-[var(--muted)]">{STOREFRONT_OWNER_ACCESS_DENIED_MESSAGE}</p>
        <Link href="/" className="mt-6 inline-block">
          <Button variant="outline">Back to store</Button>
        </Link>
      </div>
    );
  }

  return (
    <>
      <Suspense fallback={null}>
        <StorefrontOwnerNav />
      </Suspense>
      <div className="mt-6">
        <ProductsManager
          initialTab={initialTab}
          initialEditProductId={initialEditProductId}
          readOnly={false}
        />
      </div>
    </>
  );
}