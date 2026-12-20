import { NextResponse } from 'next/server';
import { onboardingClientMetaOnly } from '@/lib/server/onboarding-api-response';

export async function GET() {
  return NextResponse.json(onboardingClientMetaOnly());
}