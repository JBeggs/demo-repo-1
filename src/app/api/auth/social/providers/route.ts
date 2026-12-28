import { NextResponse } from 'next/server';
import { serverSocialProviders } from '@/lib/server/backend-server';

export async function GET() {
  const { providers } = await serverSocialProviders();
  return NextResponse.json({ providers });
}