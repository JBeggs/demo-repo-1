'use client';

import Link from 'next/link';
import type { CSSProperties, ReactNode } from 'react';
import { AuthBrandHeader } from '@/components/auth/auth-brand-header';
import { useAuthBranding } from '@/components/auth/use-auth-branding';
import { Card, CardContent } from '@/components/ui/card';

export function AuthPageLayout({
  children,
  title,
  subtitle,
}: {
  children: ReactNode;
  title: string;
  subtitle?: string;
}) {
  const branding = useAuthBranding();
  const brandStyle = {
    '--auth-brand': branding.brandColor,
  } as CSSProperties;

  return (
    <div
      className="flex min-h-screen flex-col items-center justify-center bg-gradient-to-b from-[var(--accent-soft)] to-[var(--background)] px-4 py-10"
      style={brandStyle}
    >
      <div className="w-full max-w-md">
        <AuthBrandHeader branding={branding} />
        <Card className="border-[var(--border)] bg-[var(--surface)] shadow-xl shadow-black/5 dark:shadow-black/20">
          <CardContent className="px-6 py-8 sm:px-8">
            <h1 className="text-2xl font-semibold tracking-tight text-[var(--foreground)]">{title}</h1>
            {subtitle && (
              <p className="mt-2 text-sm leading-relaxed text-[var(--muted)]">{subtitle}</p>
            )}
            <div className="mt-6">{children}</div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

export function AuthPrimaryButton({
  children,
  className = '',
  isLoading,
  disabled,
  type = 'submit',
  onClick,
}: {
  children: ReactNode;
  className?: string;
  isLoading?: boolean;
  disabled?: boolean;
  type?: 'submit' | 'button';
  onClick?: () => void;
}) {
  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled || isLoading}
      className={`inline-flex w-full items-center justify-center rounded-lg px-6 py-3 text-base font-medium text-white transition-opacity hover:opacity-90 focus:outline-none focus:ring-2 focus:ring-[var(--auth-brand)] focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 ${className}`}
      style={{ backgroundColor: 'var(--auth-brand)' }}
    >
      {isLoading ? 'Please wait…' : children}
    </button>
  );
}

export function AuthErrorBanner({ message }: { message: string }) {
  return (
    <div
      role="alert"
      className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800 dark:border-red-900/50 dark:bg-red-950/40 dark:text-red-200"
    >
      {message}
    </div>
  );
}

export function AuthTextLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Link
      href={href}
      className="font-medium text-[var(--auth-brand)] underline-offset-2 hover:underline"
    >
      {children}
    </Link>
  );
}

export function PasswordField({
  id,
  label,
  value,
  onChange,
  show,
  onToggleShow,
  autoComplete,
  error,
  placeholder,
  name,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (v: string) => void;
  show: boolean;
  onToggleShow: () => void;
  autoComplete: string;
  error?: string;
  placeholder?: string;
  name?: string;
}) {
  return (
    <div className="relative">
      <label htmlFor={id} className="mb-1.5 block text-sm font-medium text-[var(--foreground)]">
        {label}
      </label>
      <input
        id={id}
        name={name}
        type={show ? 'text' : 'password'}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        required
        autoComplete={autoComplete}
        className={`w-full rounded-lg border bg-[var(--surface)] px-3 py-2.5 pr-11 text-sm text-[var(--foreground)] placeholder:text-[var(--muted)] focus:outline-none focus:ring-2 focus:ring-[var(--auth-brand)] ${
          error ? 'border-red-400' : 'border-[var(--border)]'
        }`}
      />
      <button
        type="button"
        onClick={onToggleShow}
        className="absolute right-2 top-[34px] rounded-md p-1.5 text-[var(--muted)] hover:bg-[var(--accent-soft)] hover:text-[var(--foreground)]"
        aria-label={show ? 'Hide password' : 'Show password'}
      >
        {show ? (
          <svg className="h-5 w-5" aria-hidden fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268 2.943 9.543 7a10.025 10.025 0 01-4.132 5.411m0 0L21 21" />
          </svg>
        ) : (
          <svg className="h-5 w-5" aria-hidden fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
          </svg>
        )}
      </button>
      {error && <p className="mt-1 text-xs text-red-600 dark:text-red-400">{error}</p>}
    </div>
  );
}