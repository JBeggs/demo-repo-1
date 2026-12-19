import { test, expect } from '@playwright/test';

const useReal = process.env.E2E_REAL_BACKEND_VERIFY === '1';

test.describe('real 3pillars backend smoke', () => {
  test.skip(!useReal, 'Set E2E_REAL_BACKEND_VERIFY=1 to run against https://3pillars.pythonanywhere.com/api');

  test('(R1) check-availability proxies to backend', async ({ request }) => {
    const res = await request.post('/api/onboarding/check-availability', {
      data: { kind: 'email', value: 'real-backend-smoke@example.com' },
    });
    expect(res.status()).toBe(200);
    const body = await res.json();
    expect(body.ok).toBe(true);
    expect(body).toHaveProperty('available');
  });

  test('(R2) onboarding AI session mint uses backend', async ({ request }) => {
    const res = await request.get('/api/ai/usage');
    expect(res.ok()).toBeTruthy();
    const body = (await res.json()) as { available?: boolean };
    expect(body.available).toBe(true);
  });

  test('(R3) bad owner login surfaces backend message', async ({ request }) => {
    const res = await request.post('/api/store/sign-in', {
      data: { email: 'nobody@example.com', password: 'wrong-password-xyz' },
    });
    expect(res.status()).toBeGreaterThanOrEqual(400);
    const body = (await res.json()) as { error?: string; debugError?: { message?: string } };
    expect(body.error).toMatch(/invalid|password|username/i);
    if (body.debugError) {
      expect(body.debugError.message).toBeTruthy();
    }
  });

  test('(R4) /api/ai/usage surfaces the backend error instead of a default allowance', async ({
    request,
  }) => {
    const res = await request.get('/api/ai/usage', {
      headers: {
        Authorization: 'Bearer not-a-real-token',
        'X-Company-Id': '122e452e-10a8-4646-ae18-880935f0ce96',
      },
    });
    const body = (await res.json()) as {
      available?: boolean;
      estimated?: boolean;
      error?: string;
      showDebugErrors?: boolean;
      debugError?: { message?: string };
    };
    expect(res.status()).toBeGreaterThanOrEqual(400);
    expect(body.available).toBe(false);
    expect(body.estimated).toBeUndefined();
    expect(body.error).toBeTruthy();
    expect(body.showDebugErrors).toBe(true);
    expect(body.debugError?.message).toBeTruthy();
  });
});