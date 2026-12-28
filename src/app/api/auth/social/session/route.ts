import { NextResponse } from 'next/server';
import {
  clearSocialSessionCookie,
  readSocialSessionFromStore,
  socialSessionToPublic,
} from '@/lib/server/social-auth-cookies';

export async function GET() {
  const session = await readSocialSessionFromStore();
  if (!session) {
    return NextResponse.json({ session: null }, { status: 404 });
  }
  return NextResponse.json({ session: socialSessionToPublic(session) });
}

export async function DELETE() {
  const response = NextResponse.json({ ok: true });
  clearSocialSessionCookie(response);
  return response;
}