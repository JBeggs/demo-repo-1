import { NextResponse } from 'next/server';
import { loadSiteConfigFromDisk } from '@/lib/server/load-site-config';

const NEUTRAL_PRIMARY = '#4F46E5';

export async function GET() {
  const config = await loadSiteConfigFromDisk();
  if (!config) {
    return NextResponse.json({
      hasSite: false,
      name: null,
      logoUrl: null,
      brandColor: NEUTRAL_PRIMARY,
    });
  }
  return NextResponse.json({
    hasSite: true,
    name: config.name,
    logoUrl: config.logoUrl || null,
    brandColor: config.brandColor || NEUTRAL_PRIMARY,
  });
}