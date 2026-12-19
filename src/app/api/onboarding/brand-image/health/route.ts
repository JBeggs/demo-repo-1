import { NextResponse } from 'next/server';
import { getBrandImageHealthReport } from '@/lib/server/onboarding-brand-image-health';

export const runtime = 'nodejs';

/** Env presence check for Vercel onboarding brand images (no secret values). */
export async function GET() {
  return NextResponse.json(getBrandImageHealthReport());
}