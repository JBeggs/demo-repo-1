'use client';

import Link from 'next/link';
import { useState } from 'react';
import { auth } from '@/lib/api';
import { formatClientApiError } from '@/lib/api-client-error';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = email.trim();
    if (!trimmed) {
      setError('Enter your email address.');
      return;
    }
    setLoading(true);
    setError(null);
    setMessage(null);
    try {
      const res = await auth.requestPasswordReset(trimmed);
      setMessage(
        res.message ||
          'If an account exists for this email, password reset instructions were sent.'
      );
    } catch (err) {
      setError(formatClientApiError(err));
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="mx-auto max-w-md space-y-6 px-4 py-12">
      <h1 className="text-2xl font-bold text-[var(--foreground)]">Reset your password</h1>
      <p className="text-sm text-[var(--muted)]">
        Enter the email you used to shop with us. We will send reset instructions when the address is
        registered.
      </p>
      <form onSubmit={onSubmit} className="space-y-4" aria-labelledby="forgot-password-heading">
        <Input
          label="Email"
          name="email"
          id="forgot-password-email"
          type="email"
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
        />
        {error ? (
          <p role="alert" className="text-sm text-red-600 dark:text-red-400">
            {error}
          </p>
        ) : null}
        {message ? (
          <p role="status" className="text-sm text-[var(--foreground)]">
            {message}
          </p>
        ) : null}
        <Button type="submit" disabled={loading}>
          {loading ? 'Sending…' : 'Send reset link'}
        </Button>
      </form>
      <p className="text-sm text-[var(--muted)]">
        <Link href="/login" className="font-medium text-[var(--accent)] underline">
          Back to sign in
        </Link>
      </p>
    </main>
  );
}
