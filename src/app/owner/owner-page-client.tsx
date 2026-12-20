'use client';

import { Suspense, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ThemeToggle } from '@/components/theme/theme-toggle';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/lib/auth-context';
import { loginUrlWithReturn } from '@/lib/auth-redirect';
import { OwnerDashboard } from '@/components/owner/owner-dashboard';
import { SiteResetControl } from '@/components/onboarding/site-reset-control';

function SiteResetBridge({ language }: { language: string }) {
  return <SiteResetControl chatLanguage={language} />;
}
import { OwnerAiEditor } from '@/components/owner/owner-ai-editor';
import type { SiteConfig } from '@/lib/site-config';
import {
  STOREFRONT_OWNER_ACCESS_DENIED_MESSAGE,
  resolveStorefrontOwnerPageAccess,
} from '@/lib/storefront/storefront-owner-page-access';

export function OwnerPageClient({
  config,
  language,
  demoEditor = false,
  mockOwner = false,
  initialTab,
}: {
  config: SiteConfig | null;
  language: string;
  demoEditor?: boolean;
  mockOwner?: boolean;
  initialTab?: string;
}) {
  const router = useRouter();
  const { isAuthenticated, isLoading, canManageCompany } = useAuth();

  const access = resolveStorefrontOwnerPageAccess({
    authLoading: isLoading,
    isAuthenticated,
    canManage: canManageCompany,
  });

  useEffect(() => {
    if (mockOwner || demoEditor) return;
    if (access === 'sign_in') {
      router.replace(loginUrlWithReturn('/owner'));
    }
  }, [access, demoEditor, mockOwner, router]);

  if (demoEditor && process.env.NEXT_PUBLIC_MOCK_API === 'true') {
    return (
      <OwnerShell>
        <div className="mb-4 flex justify-end">
          <ThemeToggle />
        </div>
        <OwnerAiEditor language={language} demoPreview />
      </OwnerShell>
    );
  }

  if (!config) {
    return (
      <OwnerShell>
        <div className="mb-4">
          <SiteResetBridge language={language} />
        </div>
        <CardMessage
          title="Site not launched yet"
          body="Finish onboarding on the home page first. Once your site is live, return here to manage it."
          action={
            <Link href="/">
              <Button>Go to setup</Button>
            </Link>
          }
        />
      </OwnerShell>
    );
  }

  if (access === 'loading' && !mockOwner) {
    return (
      <OwnerShell className="text-sm text-[var(--muted)]">Loading…</OwnerShell>
    );
  }

  if (mockOwner && config) {
    return (
      <Suspense fallback={<OwnerShell className="text-sm text-[var(--muted)]">Loading…</OwnerShell>}>
        <OwnerDashboard config={config} language={language} initialTab={initialTab} />
      </Suspense>
    );
  }

  if (access === 'sign_in') {
    return (
      <OwnerShell className="text-sm text-[var(--muted)]">
        Redirecting to sign in…
      </OwnerShell>
    );
  }

  if (access === 'denied') {
    return (
      <OwnerShell>
        <CardMessage
          title="Access not allowed"
          body={STOREFRONT_OWNER_ACCESS_DENIED_MESSAGE}
          action={
            <Link href="/">
              <Button variant="outline">Back to store</Button>
            </Link>
          }
        />
      </OwnerShell>
    );
  }

  return (
    <Suspense fallback={<OwnerShell className="text-sm text-[var(--muted)]">Loading…</OwnerShell>}>
      <OwnerDashboard config={config} language={language} initialTab={initialTab} />
    </Suspense>
  );
}

function CardMessage({
  title,
  body,
  action,
}: {
  title: string;
  body: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="mx-auto max-w-lg rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-8 text-center shadow-sm">
      <h1 className="text-xl font-semibold">{title}</h1>
      <p className="mt-2 text-sm text-[var(--muted)]">{body}</p>
      {action && <div className="mt-6">{action}</div>}
    </div>
  );
}

function OwnerShell({
  children,
  className,
}: {
  children?: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={`min-h-screen bg-[var(--background)] px-4 py-12 ${className || ''}`}>
      {children}
    </div>
  );
}