import { mockApiEnabled } from './mock-backend';

/** Mock /api/test/e2e/* helpers must never run on live Vercel production. */
export function e2eTestRoutesAllowed(): boolean {
  if (process.env.VERCEL_ENV === 'production') return false;
  if (!mockApiEnabled()) return false;
  return (
    process.env.E2E_TEST_HELPERS === 'true' ||
    process.env.NEXT_PUBLIC_E2E_TEST_HELPERS === 'true'
  );
}