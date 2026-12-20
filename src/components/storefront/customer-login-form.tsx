'use client';

import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useEffect, useState } from 'react';
import { Eye, EyeOff, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useCustomerAuth } from '@/lib/customer-auth/customer-auth-context';
import {
  refreshStorefrontRoleFromApi,
  resolveStorefrontRoleFromStoredSession,
} from '@/lib/storefront/refresh-storefront-role';
import { clearCustomerSession } from '@/lib/customer-auth/storage';
import { getStorefrontBearerToken } from '@/lib/storefront/storefront-session-sync';
import { storefrontPostAuthDestination } from '@/lib/storefront/storefront-post-auth';
import { sfString } from '@/lib/i18n/storefront-ui';
import { useStorefrontLang } from '@/lib/i18n/storefront-lang-context';

type LoginView = 'checking' | 'form' | 'redirecting';

export function CustomerLoginForm() {
  const lang = useStorefrontLang();
  const { login } = useCustomerAuth();
  const router = useRouter();
  const params = useSearchParams();
  const next = params.get('next');
  const ownerDestination = Boolean(next?.startsWith('/owner'));
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [view, setView] = useState<LoginView>('checking');

  useEffect(() => {
    const token = getStorefrontBearerToken();
    if (!token) {
      setView('form');
      return;
    }

    let cancelled = false;
    (async () => {
      try {
        const storedRole = resolveStorefrontRoleFromStoredSession();
        const role = storedRole ?? (await refreshStorefrontRoleFromApi());
        if (cancelled) return;
        const destination = storefrontPostAuthDestination({ role, next });
        setView('redirecting');
        router.replace(destination);
      } catch (err) {
        if (cancelled) return;
        clearCustomerSession();
        setError(err instanceof Error ? err.message : sfString(lang, 'sessionVerifyFailed'));
        setView('form');
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [next, router]);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const { role } = await login(email, password);
      const destination = storefrontPostAuthDestination({ role, next });
      setView('redirecting');
      router.replace(destination);
    } catch (err) {
      setError(err instanceof Error ? err.message : sfString(lang, 'loginFailed'));
      setView('form');
    } finally {
      setLoading(false);
    }
  }

  if (view === 'checking' || view === 'redirecting') {
    return (
      <div className="mx-auto max-w-md py-12 text-center text-sm text-[var(--muted)]">
        <Loader2 className="mx-auto mb-2 h-6 w-6 animate-spin" aria-hidden />
        {view === 'checking' ? sfString(lang, 'checkingAccount') : sfString(lang, 'redirecting')}
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-md space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[var(--foreground)]">
          {ownerDestination ? sfString(lang, 'signInOwnerTitle') : sfString(lang, 'signInShopTitle')}
        </h1>
        <p className="mt-2 text-sm text-[var(--muted)]">
          {ownerDestination ? sfString(lang, 'signInOwnerSubtitle') : sfString(lang, 'signInShopSubtitle')}
        </p>
      </div>

      <form onSubmit={onSubmit} className="space-y-4 rounded-xl border border-[var(--border)] p-6">
        <p className="text-sm text-[var(--muted)]">
          {sfString(lang, 'newHere')}{' '}
          <Link
            href="/account/signup"
            className="inline-flex min-h-11 min-w-11 items-center py-2 text-[var(--accent)] underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)]"
          >
            {sfString(lang, 'createAccountLink')}
          </Link>
        </p>
        <Input
          type="email"
          label={sfString(lang, 'labelEmail')}
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
        <div className="relative">
          <Input
            type={showPassword ? 'text' : 'password'}
            label={sfString(lang, 'labelPassword')}
            required
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
          <button
            type="button"
            className="absolute right-2 top-[2.1rem] rounded p-1 text-[var(--muted)] hover:text-[var(--foreground)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)]"
            onClick={() => setShowPassword((v) => !v)}
            aria-label={showPassword ? sfString(lang, 'hidePassword') : sfString(lang, 'showPassword')}
          >
            {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
          </button>
        </div>
        <Link
          href="/account/forgot-password"
          className="inline-flex min-h-11 items-center py-2 text-sm font-medium text-[var(--accent)] underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)]"
        >
          {sfString(lang, 'forgotPassword')}
        </Link>
        {error && <p className="text-sm text-red-600">{error}</p>}
        <Button type="submit" className="w-full" disabled={loading} isLoading={loading}>
          {loading ? sfString(lang, 'signingIn') : sfString(lang, 'signInButton')}
        </Button>
      </form>
    </div>
  );
}