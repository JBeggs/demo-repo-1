'use client';

import Image from 'next/image';
import Link from 'next/link';
import { Store } from 'lucide-react';
import type { AuthBranding } from '@/components/auth/auth-types';

export function AuthBrandHeader({ branding }: { branding: AuthBranding }) {
  const { name, logoUrl, brandColor, hasSite } = branding;
  const primary = brandColor || '#4F46E5';

  const mark = logoUrl ? (
    <div className="relative mx-auto h-16 w-16 overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)] shadow-sm">
      <Image src={logoUrl} alt="" fill className="object-contain p-1.5" sizes="64px" unoptimized />
    </div>
  ) : hasSite && name ? (
    <div
      className="mx-auto flex h-16 max-w-xs items-center justify-center rounded-2xl px-4 text-lg font-semibold tracking-tight text-white shadow-md"
      style={{ backgroundColor: primary }}
    >
      {name}
    </div>
  ) : (
    <div
      className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-500 to-violet-600 text-white shadow-md dark:from-indigo-600 dark:to-violet-700"
      aria-hidden
    >
      <Store className="h-7 w-7" />
    </div>
  );

  return (
    <div className="mb-8 text-center">
      <Link href="/" className="inline-block transition-opacity hover:opacity-90">
        {mark}
        {name && logoUrl && (
          <p className="mt-3 text-lg font-semibold text-[var(--foreground)]">{name}</p>
        )}
        {!hasSite && (
          <p className="mt-3 text-sm text-[var(--muted)]">Business account</p>
        )}
      </Link>
    </div>
  );
}