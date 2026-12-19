'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { RotateCcw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { useAuth } from '@/lib/auth-context';
import {
  SUPERUSER_START_OVER_CONFIRM_EN,
  runOnboardingStartOver,
} from '@/lib/onboarding/onboarding-reset';

export function SuperuserStartOverControl() {
  const router = useRouter();
  const { isSuperuser } = useAuth();
  const [siteLaunched, setSiteLaunched] = useState(false);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch('/api/onboarding/progress', { credentials: 'include' });
        const data = (await res.json()) as { configured?: boolean };
        if (!cancelled) setSiteLaunched(Boolean(data.configured));
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const onStartOver = async () => {
    setError(null);
    if (!window.confirm(SUPERUSER_START_OVER_CONFIRM_EN)) return;
    setSubmitting(true);
    try {
      await runOnboardingStartOver();
      router.push('/');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Start over failed');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading || !isSuperuser || !siteLaunched) {
    return null;
  }

  return (
    <Card className="mb-4 border-violet-200 bg-violet-50 dark:border-violet-900 dark:bg-violet-950/40">
      <CardContent className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="font-medium text-violet-950 dark:text-violet-100">Start over / new site</p>
          <p className="mt-1 text-sm text-violet-900/90 dark:text-violet-200/90">
            Clears onboarding answers and draft only so you can run setup again. Does not delete
            this deployed site, your company, or any GitHub repos.
          </p>
          {error && <p className="mt-2 text-sm text-red-600">{error}</p>}
        </div>
        <Button
          type="button"
          variant="outline"
          className="shrink-0 gap-2 border-violet-300 bg-[var(--surface)] dark:bg-violet-950"
          disabled={submitting}
          onClick={() => void onStartOver()}
        >
          <RotateCcw className="h-4 w-4" aria-hidden />
          {submitting ? 'Clearing…' : 'Start over / new site'}
        </Button>
      </CardContent>
    </Card>
  );
}