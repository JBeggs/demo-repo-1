import { readFile, writeFile, mkdir } from 'fs/promises';
import path from 'path';
import { serverWritablePath } from './server-writable-path';
import {
  DEFAULT_AI_PLAN_ID,
  type AiPlanId,
} from '@/config/ai-allowances';
import { mockApiEnabled, mockBackend } from './mock-backend';
import type { CompanyAiUsage } from './ai-usage-types';
import { AiAllowanceExceededError, aiUsageStatus } from './ai-usage-types';
import { randomUUID } from 'crypto';

/** Writable on a single Node host; on Vercel serverless this file is ephemeral — set AI_USAGE_BACKEND=true for durable counts. */
export function resolveAiUsageDataDir(): string {
  return serverWritablePath('data');
}

const USAGE_FILE = path.join(resolveAiUsageDataDir(), 'ai-usage.json');

const pendingRefunds = new Map<
  string,
  { companyId: string; kind: 'monthly' | 'credit' }
>();

function currentPeriodKey(): string {
  const d = new Date();
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`;
}

function normalizeUsage(raw: CompanyAiUsage): CompanyAiUsage {
  const periodKey = currentPeriodKey();
  const planId = raw.planId || DEFAULT_AI_PLAN_ID;
  if (raw.periodKey !== periodKey) {
    return {
      companyId: raw.companyId,
      planId,
      periodKey,
      monthlyUsed: 0,
      creditBalance: raw.creditBalance || 0,
    };
  }
  return {
    companyId: raw.companyId,
    planId,
    periodKey: raw.periodKey,
    monthlyUsed: raw.monthlyUsed || 0,
    creditBalance: raw.creditBalance || 0,
  };
}

async function readAll(): Promise<Record<string, CompanyAiUsage>> {
  if (mockApiEnabled()) {
    return mockBackend.aiUsageStore();
  }
  try {
    const raw = await readFile(USAGE_FILE, 'utf8');
    return JSON.parse(raw) as Record<string, CompanyAiUsage>;
  } catch {
    return {};
  }
}

async function writeAll(data: Record<string, CompanyAiUsage>): Promise<void> {
  if (mockApiEnabled()) {
    mockBackend.aiUsageReplace(data);
    return;
  }
  await mkdir(resolveAiUsageDataDir(), { recursive: true });
  await writeFile(USAGE_FILE, JSON.stringify(data, null, 2) + '\n', 'utf8');
}

export async function localGetCompanyAiUsage(companyId: string): Promise<CompanyAiUsage> {
  const all = await readAll();
  const existing = all[companyId];
  const base: CompanyAiUsage = existing
    ? normalizeUsage(existing)
    : {
        companyId,
        planId: DEFAULT_AI_PLAN_ID,
        periodKey: currentPeriodKey(),
        monthlyUsed: 0,
        creditBalance: 0,
      };
  if (!existing || existing.periodKey !== base.periodKey) {
    all[companyId] = base;
    await writeAll(all);
  }
  return base;
}

export async function localSaveCompanyAiUsage(usage: CompanyAiUsage): Promise<void> {
  const all = await readAll();
  all[usage.companyId] = normalizeUsage(usage);
  await writeAll(all);
}

export async function localConsumeOneAiEdit(
  companyId: string,
  consumptionId: string = randomUUID()
): Promise<{
  usage: CompanyAiUsage;
  consumptionId: string;
}> {
  const usage = await localGetCompanyAiUsage(companyId);
  const status = aiUsageStatus(usage);
  if (!status.canConsume) {
    throw new AiAllowanceExceededError(status);
  }
  const kind: 'monthly' | 'credit' =
    status.monthlyRemaining > 0 ? 'monthly' : 'credit';
  if (kind === 'monthly') {
    usage.monthlyUsed += 1;
  } else {
    usage.creditBalance = Math.max(0, usage.creditBalance - 1);
  }
  await localSaveCompanyAiUsage(usage);
  pendingRefunds.set(consumptionId, { companyId, kind });
  return { usage, consumptionId };
}

export async function localRefundAiEdit(companyId: string, consumptionId: string): Promise<void> {
  const snap = pendingRefunds.get(consumptionId);
  if (!snap || snap.companyId !== companyId) return;
  pendingRefunds.delete(consumptionId);
  const usage = await localGetCompanyAiUsage(companyId);
  if (snap.kind === 'monthly') {
    usage.monthlyUsed = Math.max(0, usage.monthlyUsed - 1);
  } else {
    usage.creditBalance += 1;
  }
  await localSaveCompanyAiUsage(usage);
}

export async function localAddCredits(companyId: string, credits: number): Promise<CompanyAiUsage> {
  const usage = await localGetCompanyAiUsage(companyId);
  usage.creditBalance += credits;
  await localSaveCompanyAiUsage(usage);
  return usage;
}