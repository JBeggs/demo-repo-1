'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/lib/auth-context';
import { Input } from '@/components/ui/input';
import { ApiError } from '@/lib/api';
import { isValidEmail } from '@/lib/auth/validate-email';
import {
  AuthErrorBanner,
  AuthPageLayout,
  AuthPrimaryButton,
  AuthTextLink,
  PasswordField,
} from '@/components/auth/auth-page-layout';

export function SignupClient() {
  const router = useRouter();
  const { register } = useAuth();
  const [formData, setFormData] = useState({
    email: '',
    password: '',
    password2: '',
    company_name: '',
    first_name: '',
    last_name: '',
  });
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (fieldErrors[name]) {
      setFieldErrors((prev) => {
        const next = { ...prev };
        delete next[name];
        return next;
      });
    }
  };

  const validateForm = (): boolean => {
    const errors: Record<string, string> = {};

    if (!formData.email) {
      errors.email = 'Email is required';
    } else if (!isValidEmail(formData.email)) {
      errors.email = 'Enter a valid email address';
    }

    if (!formData.password) {
      errors.password = 'Password is required';
    } else if (formData.password.length < 8) {
      errors.password = 'Use at least 8 characters';
    }

    if (formData.password !== formData.password2) {
      errors.password2 = 'Passwords do not match';
    }

    if (!formData.company_name.trim()) {
      errors.company_name = 'Business name is required';
    }

    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!validateForm()) return;

    setIsLoading(true);

    try {
      const result = await register(formData);
      const needsVerification =
        result.email_verification_required || result.pending_approval;

      if (authHasSession(result)) {
        router.push('/wizard');
        return;
      }

      setSuccessMessage(
        needsVerification
          ? `${result.message} Check your email to verify your account, then sign in to continue.`
          : `${result.message} You can sign in to continue.`
      );
    } catch (err) {
      if (err instanceof ApiError) {
        if (err.data && typeof err.data === 'object') {
          const raw = err.data as Record<string, unknown>;
          const fieldSource =
            raw.error && typeof raw.error === 'object'
              ? (raw.error as Record<string, string[]>)
              : (raw as Record<string, string[]>);
          const newFieldErrors: Record<string, string> = {};
          for (const [key, messages] of Object.entries(fieldSource)) {
            if (Array.isArray(messages) && messages.length > 0) {
              newFieldErrors[key] = messages[0];
            }
          }
          if (Object.keys(newFieldErrors).length > 0) {
            setFieldErrors(newFieldErrors);
          } else {
            setError(err.message || 'Registration failed. Please try again.');
          }
        } else {
          setError(err.message || 'Registration failed. Please try again.');
        }
      } else {
        setError('Something went wrong. Please try again.');
      }
    } finally {
      setIsLoading(false);
    }
  };

  function authHasSession(result: { access?: string; refresh?: string }): boolean {
    return Boolean(result.access && result.refresh);
  }

  return (
    <AuthPageLayout
      title="Create account"
      subtitle="Set up your business profile. You can launch your storefront from the setup wizard afterward."
    >
      {successMessage ? (
        <div className="space-y-4">
          <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900 dark:border-emerald-900/40 dark:bg-emerald-950/30 dark:text-emerald-100">
            {successMessage}
          </div>
          <AuthPrimaryButton type="button" onClick={() => router.push('/login')}>
            Go to sign in
          </AuthPrimaryButton>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          {error && <AuthErrorBanner message={error} />}

          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              name="first_name"
              label="First name"
              value={formData.first_name}
              onChange={handleChange}
              placeholder="Jane"
              error={fieldErrors.first_name}
            />
            <Input
              name="last_name"
              label="Last name"
              value={formData.last_name}
              onChange={handleChange}
              placeholder="Doe"
              error={fieldErrors.last_name}
            />
          </div>

          <Input
            name="company_name"
            label="Business name"
            value={formData.company_name}
            onChange={handleChange}
            placeholder="Your business"
            required
            error={fieldErrors.company_name}
          />

          <Input
            type="email"
            name="email"
            label="Email"
            value={formData.email}
            onChange={handleChange}
            onBlur={() => {
              if (formData.email && !isValidEmail(formData.email)) {
                setFieldErrors((prev) => ({
                  ...prev,
                  email: 'Enter a valid email address',
                }));
              }
            }}
            placeholder="you@yourbusiness.co.za"
            required
            autoComplete="email"
            error={fieldErrors.email}
          />

          <PasswordField
            id="signup-password"
            name="password"
            label="Password"
            value={formData.password}
            onChange={(v) => {
              setFormData((prev) => ({ ...prev, password: v }));
              if (fieldErrors.password) {
                setFieldErrors((prev) => {
                  const next = { ...prev };
                  delete next.password;
                  return next;
                });
              }
            }}
            show={showPassword}
            onToggleShow={() => setShowPassword((s) => !s)}
            autoComplete="new-password"
            placeholder="At least 8 characters"
            error={fieldErrors.password}
          />

          <Input
            type={showPassword ? 'text' : 'password'}
            name="password2"
            label="Confirm password"
            value={formData.password2}
            onChange={handleChange}
            placeholder="Repeat password"
            required
            autoComplete="new-password"
            error={fieldErrors.password2}
          />

          <AuthPrimaryButton isLoading={isLoading}>Create account</AuthPrimaryButton>
        </form>
      )}

      {!successMessage && (
        <p className="mt-6 text-center text-sm text-[var(--muted)]">
          Already registered? <AuthTextLink href="/login">Sign in</AuthTextLink>
        </p>
      )}
    </AuthPageLayout>
  );
}