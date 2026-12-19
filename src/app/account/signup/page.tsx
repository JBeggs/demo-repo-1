'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useCustomerAuth } from '@/lib/customer-auth/customer-auth-context';
import { useStorefrontLang } from '@/lib/i18n/storefront-lang-context';
import { sfString } from '@/lib/i18n/storefront-ui';

export default function CustomerSignupPage() {
  const { register } = useCustomerAuth();
  const lang = useStorefrontLang();
  const router = useRouter();
  const [form, setForm] = useState({
    email: '',
    password: '',
    firstName: '',
    lastName: '',
    phone: '',
  });
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      await register(form);
      router.push('/account');
    } catch (err) {
      setError(err instanceof Error ? err.message : sfString(lang, 'signupFailed'));
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto max-w-md space-y-6">
      <div>
        <h1 className="text-2xl font-bold">{sfString(lang, 'signupTitle')}</h1>
        <p className="mt-2 text-sm text-[var(--muted)]">
          {sfString(lang, 'signupIntro')} {sfString(lang, 'signupHaveAccount')}{' '}
          <Link href="/login" className="inline-flex min-h-6 items-center text-[var(--accent)] underline">
            {sfString(lang, 'accountSignIn')}
          </Link>
        </p>
      </div>
      <form onSubmit={onSubmit} className="space-y-4 rounded-xl border border-[var(--border)] p-6">
        <span className="grid gap-3 sm:grid-cols-2">
          <Input
            label={sfString(lang, 'placeholderFirstName')}
            required
            value={form.firstName}
            onChange={(e) => setForm((f) => ({ ...f, firstName: e.target.value }))}
          />
          <Input
            label={sfString(lang, 'placeholderLastName')}
            required
            value={form.lastName}
            onChange={(e) => setForm((f) => ({ ...f, lastName: e.target.value }))}
          />
        </span>
        <Input
          type="email"
          label={sfString(lang, 'labelEmail')}
          required
          value={form.email}
          onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
        />
        <Input
          label={sfString(lang, 'placeholderPhone')}
          required
          placeholder="+27 …"
          value={form.phone}
          onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))}
        />
        <Input
          type="password"
          label={sfString(lang, 'labelPassword')}
          required
          autoComplete="new-password"
          value={form.password}
          onChange={(e) => setForm((f) => ({ ...f, password: e.target.value }))}
        />
        {error && <p className="text-sm text-red-600">{error}</p>}
        <Button type="submit" className="w-full" disabled={loading}>
          {loading ? sfString(lang, 'signupSubmitting') : sfString(lang, 'accountSignUp')}
        </Button>
      </form>
    </div>
  );
}