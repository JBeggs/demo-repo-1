import { NextResponse } from 'next/server';
import { readRawSiteConfigJson } from '@/lib/server/load-site-config';

export async function GET(request: Request) {
  const url = new URL(request.url);
  const expected = url.searchParams.get('version');
  const raw = await readRawSiteConfigJson();

  if (!raw) {
    return NextResponse.json({
      configured: false,
      version: null,
      live: false,
    });
  }

  const version = typeof raw.version === 'number' ? raw.version : null;
  const configured = Boolean(raw.configured);
  const live = expected ? String(version) === expected : configured;

  return NextResponse.json({
    configured,
    version,
    deployId: raw.deployId ?? null,
    live,
  });
}