import assert from 'node:assert/strict';
import { describe, it, afterEach } from 'node:test';
import {
  assertVercelAiUsageBackend,
  onboardingDraftDiskEnabled,
} from './serverless-persistence';

describe('serverless persistence policy', () => {
  const prevVercel = process.env.VERCEL;
  const prevMock = process.env.NEXT_PUBLIC_MOCK_API;
  const prevMockApi = process.env.MOCK_API;
  const prevBackend = process.env.AI_USAGE_BACKEND;

  afterEach(() => {
    if (prevVercel === undefined) delete process.env.VERCEL;
    else process.env.VERCEL = prevVercel;
    if (prevMock === undefined) delete process.env.NEXT_PUBLIC_MOCK_API;
    else process.env.NEXT_PUBLIC_MOCK_API = prevMock;
    if (prevMockApi === undefined) delete process.env.MOCK_API;
    else process.env.MOCK_API = prevMockApi;
    if (prevBackend === undefined) delete process.env.AI_USAGE_BACKEND;
    else process.env.AI_USAGE_BACKEND = prevBackend;
  });

  it('skips onboarding draft disk on Vercel when not mocking', () => {
    process.env.VERCEL = '1';
    delete process.env.NEXT_PUBLIC_MOCK_API;
    delete process.env.MOCK_API;
    assert.equal(onboardingDraftDiskEnabled(), false);
  });

  it('allows draft disk when mock API simulates local disk', () => {
    process.env.VERCEL = '1';
    process.env.NEXT_PUBLIC_MOCK_API = 'true';
    process.env.MOCK_API = 'true';
    assert.equal(onboardingDraftDiskEnabled(), true);
  });

  it('requires AI_USAGE_BACKEND on Vercel without mock', () => {
    process.env.VERCEL = '1';
    delete process.env.NEXT_PUBLIC_MOCK_API;
    delete process.env.MOCK_API;
    delete process.env.AI_USAGE_BACKEND;
    assert.throws(() => assertVercelAiUsageBackend(), /AI_USAGE_BACKEND/);
  });
});